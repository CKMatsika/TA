import { Router } from "express";
import * as mindmaps from "../services/mindmap-repository.js";

const router = Router();

router.get("/", async (req, res) => {
  try {
    const { notebookId, lessonId, creatorId } = req.query;
    const maps = await mindmaps.listMindMaps({
      notebookId: notebookId as string,
      lessonId: lessonId as string,
      creatorId: creatorId as string,
    });
    res.json(maps);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.post("/", async (req, res) => {
  try {
    const map = await mindmaps.createMindMap(req.body);
    res.status(201).json(map);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const map = await mindmaps.getMindMap(req.params.id);
    if (!map) return res.status(404).json({ error: "Mind map not found" });
    res.json(map);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.put("/:id", async (req, res) => {
  try {
    if (req.body.contentJson) {
      const validation = await mindmaps.validateMindMap(req.body.contentJson);
      if (!validation.valid) {
        return res.status(400).json({ error: "Invalid mind map content", details: validation.errors });
      }
    }
    const map = await mindmaps.updateMindMap(req.params.id, req.body);
    res.json(map);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.post("/validate", async (req, res) => {
  try {
    const { contentJson } = req.body;
    if (!contentJson) return res.status(400).json({ error: "contentJson required" });
    const result = await mindmaps.validateMindMap(contentJson);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    await mindmaps.deleteMindMap(req.params.id);
    res.json({ deleted: true });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

export default router;
