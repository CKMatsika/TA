import { Router } from "express";
import * as resourceService from "../services/student-resource-service.js";
import { requireAuth, AuthenticatedRequest } from "../middleware/auth-middleware.js";

const router = Router();

router.post("/resources", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const { studentProfileId, notebookId, resourceType, title, contentJson, sourceIds, isAiGenerated } = req.body;
    if (!studentProfileId || !notebookId || !resourceType || !title) {
      return res.status(400).json({ error: "studentProfileId, notebookId, resourceType, title required" });
    }
    const resource = await resourceService.createResource({ studentProfileId, notebookId, resourceType, title, contentJson, sourceIds, isAiGenerated });
    res.status(201).json(resource);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.get("/resources", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const { studentProfileId, notebookId } = req.query;
    if (!studentProfileId) return res.status(400).json({ error: "studentProfileId query param required" });
    const resources = await resourceService.listResources(studentProfileId as string, notebookId as string | undefined);
    res.json(resources);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.get("/resources/:resourceId", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const resource = await resourceService.getResource(req.params.resourceId);
    res.json(resource);
  } catch (err) {
    res.status(404).json({ error: (err as Error).message });
  }
});

router.delete("/resources/:resourceId", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    await resourceService.deleteResource(req.params.resourceId);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

export default router;
