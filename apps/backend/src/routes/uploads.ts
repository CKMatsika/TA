import { Router } from "express";
import multer from "multer";
import path from "path";
import { v4 as uuid } from "uuid";
import * as uploadRepo from "../services/upload-repository.js";
import * as sourceRepo from "../services/source-repository.js";
import { processUploadJob } from "../services/processing-pipeline.js";

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, path.join(process.cwd(), "uploads")),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `${uuid()}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = [".pdf", ".docx", ".doc", ".txt", ".md", ".pptx", ".zip"];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowed.includes(ext)) cb(null, true);
    else cb(new Error(`Unsupported file type: ${ext}`));
  },
});

const router = Router();

router.get("/", async (req, res) => {
  try {
    const { status } = req.query;
    const jobs = await uploadRepo.listUploadJobs(status as any);
    res.json(jobs);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const job = await uploadRepo.getUploadJob(req.params.id);
    if (!job) return res.status(404).json({ error: "Upload job not found" });
    res.json(job);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.post("/", upload.single("file"), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: "No file uploaded" });

    const { title, description, subjectId, topicId, gradeLevelId, notebookId } = req.body;

    const ext = path.extname(req.file.originalname).toLowerCase().replace(".", "");
    const sourceType = ext === "doc" ? "docx" : ext === "md" ? "txt" : ext as any;

    const source = await sourceRepo.createSource({
      title: title || req.file.originalname,
      description,
      subjectId,
      topicId,
      gradeLevelId,
      ownerId: "system",
      fileName: req.file.originalname,
      filePath: req.file.path,
      fileSize: req.file.size,
      mimeType: req.file.mimetype,
      sourceType,
    });

    const job = await uploadRepo.createUploadJob({
      fileName: req.file.originalname,
      filePath: req.file.path,
      fileSize: req.file.size,
      mimeType: req.file.mimetype,
      sourceId: source.id,
    });

    processUploadJob(job.id).catch(console.error);

    res.status(201).json({ source, job });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.post("/:id/process", async (req, res) => {
  try {
    const job = await uploadRepo.getUploadJob(req.params.id);
    if (!job) return res.status(404).json({ error: "Upload job not found" });

    processUploadJob(job.id).catch(console.error);

    res.json({ message: "Processing started", jobId: job.id });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    await uploadRepo.deleteUploadJob(req.params.id);
    res.status(204).send();
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

export default router;
