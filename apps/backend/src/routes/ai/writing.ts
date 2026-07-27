import { Router } from "express";
import { createWritingSession, getWritingSession, getStudentWritingSessions, saveDraft, generateWritingFeedback, updateWritingStage, } from "../../services/writing-service.js";

const router = Router();

router.post("/sessions", async (req, res) => {
  try {
    const session = await createWritingSession(req.body);
    res.status(201).json(session);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.get("/sessions/:id", async (req, res) => {
  try {
    const session = await getWritingSession(req.params.id);
    if (!session) return res.status(404).json({ error: "Session not found" });
    res.json(session);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.get("/student/:studentId/sessions", async (req, res) => {
  try {
    const sessions = await getStudentWritingSessions(req.params.studentId);
    res.json(sessions);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.post("/sessions/:id/drafts", async (req, res) => {
  try {
    const draft = await saveDraft({ sessionId: req.params.id, ...req.body });
    res.status(201).json(draft);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.post("/sessions/:id/feedback", async (req, res) => {
  try {
    const { draftVersion, studentId } = req.body;
    if (!draftVersion || !studentId) return res.status(400).json({ error: "draftVersion and studentId required" });
    const feedback = await generateWritingFeedback({ sessionId: req.params.id, studentId, draftVersion });
    res.json(feedback);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.patch("/sessions/:id/stage", async (req, res) => {
  try {
    const { stage } = req.body;
    const session = await updateWritingStage(req.params.id, stage);
    res.json(session);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

export default router;
