import { Router } from "express";
import prisma from "../../services/database.js";
import { listProviders, getProvider, listModels, getModel, } from "../../services/provider-config-service.js";
import { getStudentLimits, } from "../../services/usage-limit-service.js";
import { recordAiUsage, getDailyUsage, getStudentUsageSummary, } from "../../services/ai/index.js";
import { listTemplates, getTemplateWithVersions, getTemplateByKey, getActiveVersion, } from "../../services/prompt-service.js";
import { getAllFlags, getFlag, } from "../../services/feature-flag-service.js";

const router = Router();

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

router.get("/usage/limits", async (req, res) => {
  try {
    if (req.query.studentId) {
      const limits = await getStudentLimits(req.query.studentId as string);
      return res.json(limits);
    }
    const limits = await prisma.aIUsageLimit.findMany({ where: { scope: "global" } });
    res.json(limits);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.get("/usage/daily", async (req, res) => {
  try {
    const feature = req.query.feature as string | undefined;
    const studentId = req.query.studentId as string | undefined;
    const usage = await getDailyUsage(feature, studentId);
    res.json(usage);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.get("/usage/student/:studentId", async (req, res) => {
  try {
    const summary = await getStudentUsageSummary(req.params.studentId);
    res.json(summary);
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
    const records = await prisma.aIUsageRecord.findMany({ where, orderBy: { date: "desc" }, take: Number(req.query.limit) || 50 });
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
    const logs = await prisma.aIRequestLog.findMany({ where, orderBy: { createdAt: "desc" }, take: Number(req.query.limit) || 50 });
    res.json(logs);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.get("/prompts/templates/:id", async (req, res) => {
  try {
    const template = await getTemplateWithVersions(req.params.id);
    if (!template) return res.status(404).json({ error: "Template not found" });
    res.json(template);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.get("/prompts/templates", async (req, res) => {
  try {
    const category = req.query.category as string | undefined;
    const templates = await listTemplates(category);
    res.json(templates);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.get("/prompts/by-key/:key", async (req, res) => {
  try {
    const template = await getTemplateByKey(req.params.key);
    if (!template) return res.status(404).json({ error: "Template not found" });
    res.json(template);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.get("/prompts/active/:key", async (req, res) => {
  try {
    const version = await getActiveVersion(req.params.key);
    if (!version) return res.status(404).json({ error: "No active version found" });
    res.json(version);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.get("/flags", async (_req, res) => {
  try {
    const flags = await getAllFlags();
    res.json(flags);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.get("/flags/:feature", async (req, res) => {
  try {
    const flag = await getFlag(req.params.feature);
    res.json(flag);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

export default router;
