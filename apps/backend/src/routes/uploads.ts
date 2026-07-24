import { Router } from "express";
import * as repo from "../services/upload-repository.js";
import * as sourceRepo from "../services/source-repository.js";
import { extractTextFromFile } from "../services/document-parser.js";

const router = Router();

router.get("/", async (req, res) => {
  try {
    const { status } = req.query;
    const jobs = await repo.listUploadJobs(status as any);
    res.json(jobs);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const job = await repo.getUploadJob(req.params.id);
    if (!job) return res.status(404).json({ error: "Upload job not found" });
    res.json(job);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.post("/:id/process", async (req, res) => {
  try {
    const job = await repo.getUploadJob(req.params.id);
    if (!job) return res.status(404).json({ error: "Upload job not found" });

    await repo.updateUploadJob(job.id, { status: "PROCESSING", stage: "EXTRACTING", startedAt: new Date() });

    const source = job.sourceId ? await sourceRepo.getSource(job.sourceId) : null;
    const fileType = source ? source.sourceType : "pdf" as any;
    try {
      const text = await extractTextFromFile(job.filePath, fileType);
      if (source) {
        await sourceRepo.updateSource(source.id, {
          extractedText: text,
          wordCount: text.split(/\s+/).length,
        });
      }
      await repo.updateUploadJob(job.id, { status: "COMPLETED", stage: "COMPLETED", progress: 100, completedAt: new Date() });
    } catch (err) {
      await repo.updateUploadJob(job.id, {
        status: "FAILED",
        stage: "FAILED",
        error: (err as Error).message,
      });
    }

    const updated = await repo.getUploadJob(job.id);
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    await repo.deleteUploadJob(req.params.id);
    res.status(204).send();
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

export default router;