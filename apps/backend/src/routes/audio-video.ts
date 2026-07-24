import { Router } from "express";
import * as av from "../services/audio-video-repository.js";
import * as media from "../services/media-pipeline.js";

const router = Router();

// ── Audio Overview ───────────────────────────────────────────────────────

router.get("/audio", async (req, res) => {
  try {
    const { notebookId, lessonId, creatorId } = req.query;
    const items = await av.listAudioOverviews({
      notebookId: notebookId as string,
      lessonId: lessonId as string,
      creatorId: creatorId as string,
    });
    res.json(items);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.post("/audio", async (req, res) => {
  try {
    const overview = await av.createAudioOverview(req.body);
    res.status(201).json(overview);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.get("/audio/:id", async (req, res) => {
  try {
    const overview = await av.getAudioOverview(req.params.id);
    if (!overview) return res.status(404).json({ error: "Audio overview not found" });
    res.json(overview);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.put("/audio/:id/script", async (req, res) => {
  try {
    const script = await av.saveAudioScript(req.params.id, req.body);
    res.json(script);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.put("/audio/:id/chapters", async (req, res) => {
  try {
    const chapters = await av.saveAudioChapters(req.params.id, req.body.chapters);
    res.json(chapters);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.put("/audio/:id/asset", async (req, res) => {
  try {
    const asset = await av.saveAudioAsset(req.params.id, req.body);
    res.json(asset);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.delete("/audio/:id", async (req, res) => {
  try {
    await av.deleteAudioOverview(req.params.id);
    res.json({ deleted: true });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

// ── Video Overview ───────────────────────────────────────────────────────

router.get("/video", async (req, res) => {
  try {
    const { notebookId, lessonId, creatorId } = req.query;
    const items = await av.listVideoOverviews({
      notebookId: notebookId as string,
      lessonId: lessonId as string,
      creatorId: creatorId as string,
    });
    res.json(items);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.post("/video", async (req, res) => {
  try {
    const overview = await av.createVideoOverview(req.body);
    res.status(201).json(overview);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.get("/video/:id", async (req, res) => {
  try {
    const overview = await av.getVideoOverview(req.params.id);
    if (!overview) return res.status(404).json({ error: "Video overview not found" });
    res.json(overview);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.put("/video/:id/storyboard", async (req, res) => {
  try {
    const storyboard = await av.saveVideoStoryboard(req.params.id, req.body);
    res.json(storyboard);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.put("/video/:id/chapters", async (req, res) => {
  try {
    const chapters = await av.saveVideoChapters(req.params.id, req.body.chapters);
    res.json(chapters);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.put("/video/:id/asset", async (req, res) => {
  try {
    const asset = await av.saveVideoAsset(req.params.id, req.body);
    res.json(asset);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.delete("/video/:id", async (req, res) => {
  try {
    await av.deleteVideoOverview(req.params.id);
    res.json({ deleted: true });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

// ── Student Analytics ────────────────────────────────────────────────────

router.post("/analytics/view", async (req, res) => {
  try {
    const { studentId, resourceId, resourceType } = req.body;
    const view = await av.recordResourceView({ studentId, resourceId, resourceType });
    res.json(view);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.get("/analytics/progress/:studentId", async (req, res) => {
  try {
    const progress = await av.getStudentProgress(req.params.studentId);
    res.json(progress);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.get("/audio/:id/full", async (req, res) => {
  try {
    const overview = await media.getAudioOverviewWithScript(req.params.id);
    if (!overview) return res.status(404).json({ error: "Audio overview not found" });
    res.json(overview);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.post("/audio/:id/render", async (req, res) => {
  try {
    const result = await media.generateAudioFromScript(req.params.id, req.body);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.get("/video/:id/full", async (req, res) => {
  try {
    const overview = await media.getVideoOverviewWithStoryboard(req.params.id);
    if (!overview) return res.status(404).json({ error: "Video overview not found" });
    res.json(overview);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.post("/video/:id/render", async (req, res) => {
  try {
    const result = await media.renderVideoFromStoryboard(req.params.id, req.body);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

export default router;
