import { Router } from "express";
import multer from "multer";
import { v4 as uuid } from "uuid";
import path from "node:path";
import type { Notebook, Source } from "@teacher-assistant/shared";
import { vectorStore } from "../services/vector-store.js";
import { extractTextFromFile } from "../services/document-parser.js";

const router = Router();
const upload = multer({ dest: process.env.STORAGE_DIR ?? "./storage" });

const notebooks: Notebook[] = [];
const sources: Source[] = [];

router.get("/", (req, res) => {
  const { classId } = req.query;
  const result = classId
    ? notebooks.filter((n) => n.classId === classId)
    : notebooks;
  res.json(result);
});

router.post("/", (req, res) => {
  const { title, subject, classId } = req.body ?? {};
  if (!title || !subject) {
    return res.status(400).json({ error: "title and subject are required" });
  }
  const notebook: Notebook = {
    id: uuid(),
    title,
    subject,
    classId,
    sourceIds: [],
    createdAt: new Date().toISOString(),
  };
  notebooks.push(notebook);
  res.status(201).json(notebook);
});

router.post("/:notebookId/sources", upload.single("file"), async (req, res) => {
  const notebook = notebooks.find((n) => n.id === req.params.notebookId);
  if (!notebook) return res.status(404).json({ error: "Notebook not found" });
  if (!req.file) return res.status(400).json({ error: "file is required" });

  const source: Source = {
    id: uuid(),
    notebookId: notebook.id,
    title: req.body?.title ?? req.file.originalname,
    type: (req.body?.type as Source["type"]) ?? "text",
    filePath: path.resolve(req.file.path),
    addedAt: new Date().toISOString(),
  };
  sources.push(source);
  notebook.sourceIds.push(source.id);

  try {
    const fullText = await extractTextFromFile(source.filePath, source.type);
    await vectorStore.addSource(source, fullText);
    console.log(`Indexed source ${source.id} for notebook ${notebook.id}`);
  } catch (err) {
    console.error("Failed to index source:", err);
  }

  res.status(201).json(source);
});

router.get("/:notebookId/sources", (req, res) => {
  res.json(sources.filter((s) => s.notebookId === req.params.notebookId));
});

router.delete("/:notebookId/sources/:sourceId", (req, res) => {
  const notebook = notebooks.find((n) => n.id === req.params.notebookId);
  if (!notebook) return res.status(404).json({ error: "Notebook not found" });

  const sourceIndex = sources.findIndex((s) => s.id === req.params.sourceId);
  if (sourceIndex === -1) return res.status(404).json({ error: "Source not found" });

  sources.splice(sourceIndex, 1);
  notebook.sourceIds = notebook.sourceIds.filter((id) => id !== req.params.sourceId);
  vectorStore.removeSource(req.params.sourceId);

  res.status(204).send();
});

export default router;