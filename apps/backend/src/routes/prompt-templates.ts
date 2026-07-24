import { Router } from "express";
import * as templates from "../services/prompt-template-repository.js";

const router = Router();

router.get("/", async (req, res) => {
  try {
    const { resourceType, isActive, organisationId, isPlatformDefault } = req.query;
    const result = await templates.listTemplates({
      resourceType: resourceType as any,
      isActive: isActive !== undefined ? isActive === "true" : undefined,
      organisationId: organisationId as string,
      isPlatformDefault: isPlatformDefault !== undefined ? isPlatformDefault === "true" : undefined,
    });
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.post("/", async (req, res) => {
  try {
    const template = await templates.createTemplate(req.body);
    res.status(201).json(template);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.get("/active/:resourceType", async (req, res) => {
  try {
    const { organisationId, gradeOrForm, subject, language } = req.query;
    const template = await templates.getActiveTemplate(req.params.resourceType as any, {
      organisationId: organisationId as string,
      gradeOrForm: gradeOrForm as string,
      subject: subject as string,
      language: language as string,
    });
    if (!template) return res.status(404).json({ error: "No active template found" });
    res.json(template);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const template = await templates.getTemplate(req.params.id);
    if (!template) return res.status(404).json({ error: "Template not found" });
    res.json(template);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.put("/:id", async (req, res) => {
  try {
    const template = await templates.updateTemplate(req.params.id, req.body);
    res.json(template);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.post("/:id/deactivate", async (req, res) => {
  try {
    const template = await templates.deactivateTemplate(req.params.id);
    res.json(template);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.post("/:id/clone", async (req, res) => {
  try {
    const { newVersion } = req.body;
    const template = await templates.cloneTemplate(req.params.id, newVersion);
    res.status(201).json(template);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

export default router;
