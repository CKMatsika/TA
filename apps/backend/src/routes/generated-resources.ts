import { Router } from "express";
import * as repo from "../services/resource-repository.js";
import * as audit from "../services/audit-service.js";

const router = Router();

router.get("/", async (req, res) => {
  try {
    const { notebookId, lessonId, resourceType, status, reviewStatus, creatorId, subjectId, page, pageSize } = req.query;
    const result = await repo.listResources({
      notebookId: notebookId as string,
      lessonId: lessonId as string,
      resourceType: resourceType as string,
      status: status as string,
      reviewStatus: reviewStatus as string,
      creatorId: creatorId as string,
      subjectId: subjectId as string,
      page: page ? parseInt(page as string) : 1,
      pageSize: pageSize ? parseInt(pageSize as string) : 20,
    });
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.get("/search", async (req, res) => {
  try {
    const { q, ...filters } = req.query;
    if (!q) return res.status(400).json({ error: "Query parameter 'q' is required" });
    const result = await repo.searchResources(q as string, filters as any);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.get("/published/lesson/:lessonId", async (req, res) => {
  try {
    const resources = await repo.getPublishedResourceForLesson(req.params.lessonId);
    res.json(resources);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.get("/published/notebook/:notebookId", async (req, res) => {
  try {
    const resources = await repo.getPublishedResourceForNotebook(req.params.notebookId);
    res.json(resources);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const resource = await repo.getResource(req.params.id);
    if (!resource) return res.status(404).json({ error: "Resource not found" });
    res.json(resource);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.put("/:id", async (req, res) => {
  try {
    const resource = await repo.updateResource(req.params.id, req.body);
    res.json(resource);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.get("/:id/versions", async (req, res) => {
  try {
    const versions = await repo.getVersionHistory(req.params.id);
    res.json(versions);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.get("/:id/reviews", async (req, res) => {
  try {
    const reviews = await repo.getReviewHistory(req.params.id);
    res.json(reviews);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.post("/:id/submit-review", async (req, res) => {
  try {
    const resource = await repo.submitForReview(req.params.id);
    await audit.logAudit({
      userId: req.body.userId ?? "system",
      action: "SUBMIT_FOR_REVIEW",
      entityType: "GeneratedResource",
      entityId: req.params.id,
    });
    res.json(resource);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.post("/:id/approve", async (req, res) => {
  try {
    const { reviewerId, comment } = req.body;
    if (!reviewerId) return res.status(400).json({ error: "reviewerId required" });
    const resource = await repo.approveResource(req.params.id, reviewerId, comment);
    await audit.logAudit({
      userId: reviewerId,
      action: "APPROVE",
      entityType: "GeneratedResource",
      entityId: req.params.id,
      details: { comment },
    });
    res.json(resource);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.post("/:id/request-changes", async (req, res) => {
  try {
    const { reviewerId, comment } = req.body;
    if (!reviewerId) return res.status(400).json({ error: "reviewerId required" });
    const resource = await repo.requestChanges(req.params.id, comment ?? "Changes requested");
    await audit.logAudit({
      userId: reviewerId,
      action: "REQUEST_CHANGES",
      entityType: "GeneratedResource",
      entityId: req.params.id,
      details: { comment },
    });
    res.json(resource);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.post("/:id/reject", async (req, res) => {
  try {
    const { reviewerId, comment } = req.body;
    if (!reviewerId) return res.status(400).json({ error: "reviewerId required" });
    const resource = await repo.rejectResource(req.params.id, reviewerId, comment ?? "Rejected");
    await audit.logAudit({
      userId: reviewerId,
      action: "REJECT",
      entityType: "GeneratedResource",
      entityId: req.params.id,
      details: { comment },
    });
    res.json(resource);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.post("/:id/publish", async (req, res) => {
  try {
    const { publishedById, notes } = req.body;
    if (!publishedById) return res.status(400).json({ error: "publishedById required" });
    const resource = await repo.publishResource(req.params.id, publishedById, notes);
    await audit.logAudit({
      userId: publishedById,
      action: "PUBLISH",
      entityType: "GeneratedResource",
      entityId: req.params.id,
      details: { notes },
    });
    res.json(resource);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.post("/:id/archive", async (req, res) => {
  try {
    const resource = await repo.archiveResource(req.params.id);
    await audit.logAudit({
      userId: req.body.userId ?? "system",
      action: "ARCHIVE",
      entityType: "GeneratedResource",
      entityId: req.params.id,
    });
    res.json(resource);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

export default router;
