import { Router } from "express";
import * as progressService from "../services/student-progress-service.js";

const router = Router();

router.post("/sessions", async (req, res) => {
  try {
    const { studentId, sessionType, metadata } = req.body;
    if (!studentId || !sessionType) return res.status(400).json({ error: "studentId and sessionType required" });
    const session = await progressService.recordStudySession({ studentId, sessionType, metadata });
    res.status(201).json(session);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.post("/sessions/:id/end", async (req, res) => {
  try {
    const session = await progressService.endStudySession(req.params.id);
    res.json(session);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.post("/flashcards/review", async (req, res) => {
  try {
    const { studentId, cardId, deckId, rating } = req.body;
    if (!studentId || !cardId || !deckId || rating === undefined) {
      return res.status(400).json({ error: "studentId, cardId, deckId, and rating required" });
    }
    const review = await progressService.recordFlashcardReview({ studentId, cardId, deckId, rating });
    res.status(201).json(review);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.post("/quizzes/:quizId/submit", async (req, res) => {
  try {
    const { studentId, answers } = req.body;
    if (!studentId || !answers) return res.status(400).json({ error: "studentId and answers required" });
    const attempt = await progressService.submitQuizAttempt({ studentId, quizId: req.params.quizId, answers });
    res.status(201).json(attempt);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.post("/resources/view", async (req, res) => {
  try {
    const { studentId, resourceId, resourceType } = req.body;
    if (!studentId || !resourceId || !resourceType) {
      return res.status(400).json({ error: "studentId, resourceId, and resourceType required" });
    }
    const view = await progressService.recordResourceView({ studentId, resourceId, resourceType });
    res.status(201).json(view);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.get("/dashboard/:studentId", async (req, res) => {
  try {
    const dashboard = await progressService.getStudentDashboard(req.params.studentId);
    res.json(dashboard);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

export default router;
