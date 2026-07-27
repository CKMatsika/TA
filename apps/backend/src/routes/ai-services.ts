import { Router } from "express";
import prisma from "../services/database.js";
import { requireRole, AuthenticatedRequest } from "../middleware/auth-middleware.js";
import {
  createAudioJob,
  getAudioJob,
  listAudioJobs,
  updateAudioJobStatus,
} from "../services/audio-service.js";
import {
  createOcrJob,
  getOcrJob,
  listOcrJobs,
  processOcr,
  confirmOcrText,
  updateOcrSubject,
} from "../services/ocr-service.js";
import {
  listProviders,
  getProvider,
  createProvider,
  updateProvider,
  deleteProvider,
  listModels,
  getModel,
  createModel,
  updateModel,
  deleteModel,
} from "../services/provider-config-service.js";
import {
  checkAndEnforceLimit,
  getStudentLimits,
  setLimit,
  getOrCreateLimit,
  aggregateUsageRecords,
} from "../services/usage-limit-service.js";
import {
  generateSummary,
  getSummary,
  listStudentSummaries,
} from "../services/summary-service.js";
import {
  analyseKnowledgeGaps,
  createRemediationPlan,
  getRemediationPlan,
  listRemediationPlans,
  updateRemediationPlanStatus,
  generatePracticeForGaps,
} from "../services/remediation-service.js";

const router = Router();

router.post("/audio", async (req, res) => {
  try {
    const job = await createAudioJob(req.body);
    res.status(201).json(job);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.get("/audio/:jobId", async (req, res) => {
  try {
    const job = await getAudioJob(req.params.jobId);
    if (!job) return res.status(404).json({ error: "Audio job not found" });
    res.json(job);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.get("/audio", async (req, res) => {
  try {
    const jobs = await listAudioJobs(
      req.query.studentId as string,
      Number(req.query.limit) || 20
    );
    res.json(jobs);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.patch("/audio/:jobId/status", async (req, res) => {
  try {
    const job = await updateAudioJobStatus(req.params.jobId, req.body.status, req.body);
    res.json(job);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.post("/ocr", async (req, res) => {
  try {
    const job = await createOcrJob(req.body);
    res.status(201).json(job);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.get("/ocr/:jobId", async (req, res) => {
  try {
    const job = await getOcrJob(req.params.jobId);
    if (!job) return res.status(404).json({ error: "OCR job not found" });
    res.json(job);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.get("/ocr", async (req, res) => {
  try {
    const jobs = await listOcrJobs(
      req.query.studentId as string,
      Number(req.query.limit) || 20
    );
    res.json(jobs);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.post("/ocr/:jobId/process", async (req, res) => {
  try {
    const result = await processOcr(req.params.jobId);
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.post("/ocr/:jobId/confirm", async (req, res) => {
  try {
    const job = await confirmOcrText(req.params.jobId, req.body.correctedText);
    res.json(job);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.patch("/ocr/:jobId/subject", async (req, res) => {
  try {
    const job = await updateOcrSubject(
      req.params.jobId,
      req.body.subjectId,
      req.body.topicId
    );
    res.json(job);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.get("/providers", async (_req, res) => {
  try {
    const providers = await listProviders();
    res.json(providers);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.get("/providers/:providerId", async (req, res) => {
  try {
    const provider = await getProvider(req.params.providerId);
    if (!provider) return res.status(404).json({ error: "Provider not found" });
    res.json(provider);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.post("/providers", requireRole("PLATFORM_ADMIN", "SUPER_ADMIN"), async (req, res) => {
  try {
    const provider = await createProvider(req.body);
    res.status(201).json(provider);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.put("/providers/:providerId", requireRole("PLATFORM_ADMIN", "SUPER_ADMIN"), async (req, res) => {
  try {
    const provider = await updateProvider(req.params.providerId, req.body);
    res.json(provider);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.delete("/providers/:providerId", requireRole("PLATFORM_ADMIN", "SUPER_ADMIN"), async (req, res) => {
  try {
    await deleteProvider(req.params.providerId);
    res.json({ deleted: true });
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.get("/models", async (req, res) => {
  try {
    const models = await listModels(req.query.providerId as string);
    res.json(models);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.get("/models/:modelId", async (req, res) => {
  try {
    const model = await getModel(req.params.modelId);
    if (!model) return res.status(404).json({ error: "Model not found" });
    res.json(model);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.post("/models", requireRole("PLATFORM_ADMIN", "SUPER_ADMIN"), async (req, res) => {
  try {
    const model = await createModel(req.body);
    res.status(201).json(model);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.put("/models/:modelId", requireRole("PLATFORM_ADMIN", "SUPER_ADMIN"), async (req, res) => {
  try {
    const model = await updateModel(req.params.modelId, req.body);
    res.json(model);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.delete("/models/:modelId", requireRole("PLATFORM_ADMIN", "SUPER_ADMIN"), async (req, res) => {
  try {
    await deleteModel(req.params.modelId);
    res.json({ deleted: true });
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.get("/usage/limits", async (req, res) => {
  try {
    if (req.query.studentId) {
      const limits = await getStudentLimits(req.query.studentId as string);
      return res.json(limits);
    }
    const limits = await prisma.aIUsageLimit.findMany({
      where: { scope: "global" },
    });
    res.json(limits);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.post("/usage/limits", requireRole("PLATFORM_ADMIN", "SUPER_ADMIN"), async (req, res) => {
  try {
    const limit = await setLimit(req.body);
    res.status(201).json(limit);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.post("/usage/check", async (req, res) => {
  try {
    const result = await checkAndEnforceLimit(req.body);
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.post("/usage/aggregate", async (_req, res) => {
  try {
    const count = await aggregateUsageRecords();
    res.json({ recordsCreated: count });
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.get("/usage/records", async (req, res) => {
  try {
    const where: Record<string, unknown> = {};
    if (req.query.studentId) where.studentId = req.query.studentId;
    if (req.query.feature) where.feature = req.query.feature;
    if (req.query.date) where.date = new Date(req.query.date as string);
    const records = await prisma.aIUsageRecord.findMany({
      where,
      orderBy: { date: "desc" },
      take: Number(req.query.limit) || 50,
    });
    res.json(records);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.get("/requests", async (req, res) => {
  try {
    const where: Record<string, unknown> = {};
    if (req.query.studentId) where.studentId = req.query.studentId;
    if (req.query.feature) where.feature = req.query.feature;
    if (req.query.status) where.status = req.query.status;
    const logs = await prisma.aIRequestLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: Number(req.query.limit) || 50,
    });
    res.json(logs);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.post("/summaries/generate/:sessionId", async (req, res) => {
  try {
    const summary = await generateSummary(
      req.params.sessionId,
      req.body.studentId
    );
    res.status(201).json(summary);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.get("/summaries/session/:sessionId", async (req, res) => {
  try {
    const summary = await getSummary(req.params.sessionId);
    if (!summary) return res.status(404).json({ error: "Summary not found" });
    res.json(summary);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.get("/summaries", async (req, res) => {
  try {
    const summaries = await listStudentSummaries(
      req.query.studentId as string,
      Number(req.query.limit) || 20
    );
    res.json(summaries);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.post("/remediation/analyse", async (req, res) => {
  try {
    const analysis = await analyseKnowledgeGaps(
      req.body.studentId,
      req.body.lessonId || req.body.subjectId
    );
    res.json(analysis);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.post("/remediation/plan", async (req, res) => {
  try {
    const plan = await createRemediationPlan(req.body);
    res.status(201).json(plan);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.get("/remediation/plan/:planId", async (req, res) => {
  try {
    const plan = await getRemediationPlan(req.params.planId);
    if (!plan) return res.status(404).json({ error: "Plan not found" });
    res.json(plan);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.get("/remediation", async (req, res) => {
  try {
    const plans = await listRemediationPlans(req.query.studentId as string);
    res.json(plans);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.patch("/remediation/:planId/status", async (req, res) => {
  try {
    const plan = await updateRemediationPlanStatus(
      req.params.planId,
      req.body.status
    );
    res.json(plan);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.post("/remediation/practice", async (req, res) => {
  try {
    const questions = await generatePracticeForGaps(
      req.body.studentId,
      req.body.gaps,
      req.body.count
    );
    res.json(questions);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

export default router;
