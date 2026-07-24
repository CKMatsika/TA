import { Router } from "express";
import multer from "multer";
import * as repo from "../services/source-repository.js";
import * as uploadRepo from "../services/upload-repository.js";
import path from "node:path";

const router = Router();
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, process.env.STORAGE_DIR ?? "./storage"),
  filename: (_req, file, cb) => cb(null, `${Date.now()}-${file.originalname}`),
});
const upload = multer({ storage, limits: { fileSize: 50 * 1024 * 1024 } });

router.get("/", async (req, res) => {
  try {
    const { subjectId, topicId, gradeLevelId, ownerId, approvalStatus, search } = req.query;
    const sources = await repo.listSources({
      subjectId: subjectId as string,
      topicId: topicId as string,
      gradeLevelId: gradeLevelId as string,
      ownerId: ownerId as string,
      approvalStatus: approvalStatus as any,
      search: search as string,
    });
    res.json(sources);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.post("/", upload.single("file"), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: "file required" });

    const source = await repo.createSource({
      title: req.body.title ?? req.file.originalname,
      description: req.body.description,
      subjectId: req.body.subjectId,
      topicId: req.body.topicId,
      subTopicId: req.body.subTopicId,
      gradeLevelId: req.body.gradeLevelId,
      ownerId: req.body.ownerId ?? "default",
      fileName: req.file.originalname,
      filePath: path.resolve(req.file.path),
      fileSize: req.file.size,
      mimeType: req.file.mimetype,
      sourceType: req.body.sourceType ?? "pdf",
      tags: req.body.tags ? (Array.isArray(req.body.tags) ? req.body.tags : JSON.parse(req.body.tags)) : [],
      language: req.body.language,
    });

    await uploadRepo.createUploadJob({
      fileName: req.file.originalname,
      filePath: path.resolve(req.file.path),
      fileSize: req.file.size,
      mimeType: req.file.mimetype,
      sourceId: source.id,
    });

    res.status(201).json(source);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const source = await repo.getSource(req.params.id);
    if (!source) return res.status(404).json({ error: "Source not found" });
    res.json(source);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.put("/:id", async (req, res) => {
  try {
    const source = await repo.updateSource(req.params.id, req.body);
    res.json(source);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    await repo.deleteSource(req.params.id);
    res.status(204).send();
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.get("/:id/chunks", async (req, res) => {
  try {
    const chunks = await repo.listSourceChunks(req.params.id);
    res.json(chunks);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

export default router;