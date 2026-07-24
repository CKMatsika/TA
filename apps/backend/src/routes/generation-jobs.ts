import { Router } from "express";
import * as jobs from "../services/generation-queue.js";

const router = Router();

router.get("/", async (req, res) => {
  try {
    const { userId, status, resourceType, page, pageSize } = req.query;
    const result = await jobs.listJobs({
      userId: userId as string,
      status: status as string,
      resourceType: resourceType as string,
      page: page ? parseInt(page as string) : 1,
      pageSize: pageSize ? parseInt(pageSize as string) : 20,
    });
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const job = await jobs.getJob(req.params.id);
    if (!job) return res.status(404).json({ error: "Job not found" });
    res.json(job);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.post("/:id/retry", async (req, res) => {
  try {
    const job = await jobs.retryJob(req.params.id);
    res.json(job);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.post("/:id/cancel", async (req, res) => {
  try {
    const job = await jobs.cancelJob(req.params.id);
    res.json(job);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

export default router;
