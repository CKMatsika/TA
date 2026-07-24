import { Router } from "express";
import multer from "multer";
import { v4 as uuid } from "uuid";
import path from "path";
import type { Notebook, Source } from "@teacher-assistant/shared";

const router = Router();
const upload = multer({ dest: process.env.STORAGE_DIR ?? "./storage" });

// In-memory demo stores — replace with a real database.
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

// Upload a source document (PDF, DOCX, past paper, syllabus, etc.) into a notebook.
// The actual text extraction + embedding/indexing for retrieval happens in a
// background job — wire that up alongside your chosen vector store.
router.post("/:notebookId/sources", upload.single("file"), (req, res) => {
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

  // TODO: enqueue background job to extract text + chunk + embed `source`
  // into the vector store so it can be retrieved by the /ai/query route.

  res.status(201).json(source);
});

router.get("/:notebookId/sources", (req, res) => {
  res.json(sources.filter((s) => s.notebookId === req.params.notebookId));
});

export default router;
