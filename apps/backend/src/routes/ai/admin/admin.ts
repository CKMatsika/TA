import { Router } from "express";
import prisma from "../../../services/database.js";
import { requireRole } from "../../../middleware/auth-middleware.js";
import { createProvider, updateProvider, deleteProvider, createModel, updateModel, deleteModel, } from "../../../services/provider-config-service.js";
import { setLimit, checkAndEnforceLimit, aggregateUsageRecords, } from "../../../services/usage-limit-service.js";
import { createTemplate, createTemplateVersion, activateVersion, } from "../../../services/prompt-service.js";
import { setFlag, } from "../../../services/feature-flag-service.js";
import { resolveModerationCase, } from "../../../services/moderation-service.js";

const router = Router();
const adminOnly = requireRole("PLATFORM_ADMIN", "SUPER_ADMIN");

router.post("/providers", adminOnly, async (req, res) => {
  try {
    const provider = await createProvider(req.body);
    res.status(201).json(provider);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.put("/providers/:providerId", adminOnly, async (req, res) => {
  try {
    const provider = await updateProvider(req.params.providerId, req.body);
    res.json(provider);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.delete("/providers/:providerId", adminOnly, async (req, res) => {
  try {
    await deleteProvider(req.params.providerId);
    res.json({ deleted: true });
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.post("/models", adminOnly, async (req, res) => {
  try {
    const model = await createModel(req.body);
    res.status(201).json(model);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.put("/models/:modelId", adminOnly, async (req, res) => {
  try {
    const model = await updateModel(req.params.modelId, req.body);
    res.json(model);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.delete("/models/:modelId", adminOnly, async (req, res) => {
  try {
    await deleteModel(req.params.modelId);
    res.json({ deleted: true });
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.post("/usage/limits", adminOnly, async (req, res) => {
  try {
    const limit = await setLimit(req.body);
    res.status(201).json(limit);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.post("/usage/aggregate", adminOnly, async (_req, res) => {
  try {
    const count = await aggregateUsageRecords();
    res.json({ recordsCreated: count });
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

router.post("/prompts/templates", adminOnly, async (req, res) => {
  try {
    const template = await createTemplate(req.body);
    res.status(201).json(template);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.post("/prompts/templates/:id/versions", adminOnly, async (req, res) => {
  try {
    const version = await createTemplateVersion({ templateId: req.params.id, ...req.body });
    res.status(201).json(version);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.post("/prompts/templates/:templateId/versions/:versionId/activate", adminOnly, async (req, res) => {
  try {
    const version = await activateVersion(req.params.templateId, req.params.versionId);
    res.json(version);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.put("/flags/:feature", requireRole("PLATFORM_ADMIN", "SUPER_ADMIN"), async (req, res) => {
  try {
    const flag = await setFlag(req.params.feature, req.body);
    res.json(flag);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.patch("/moderation/cases/:id/resolve", requireRole("PLATFORM_ADMIN", "SUPER_ADMIN", "REVIEWER"), async (req, res) => {
  try {
    const { resolution, reviewedBy } = req.body;
    const case_ = await resolveModerationCase(req.params.id, resolution, reviewedBy);
    res.json(case_);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

export default router;
