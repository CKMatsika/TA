import { Router } from "express";
import * as progressService from "../services/student-progress-service.js";
import { requireAuth, AuthenticatedRequest } from "../middleware/auth-middleware.js";
import { assertCanAccessStudent, AuthorizationError, isAdmin } from "../services/authorization.js";

const router = Router();

router.post("/sessions", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const { studentId, sessionType, metadata } = req.body;
    if (!studentId || !sessionType) return res.status(400).json({ error: "studentId and sessionType required" });
    if (req.user && !isAdmin(req.user) && req.user.sub !== studentId) {
      return res.status(403).json({ error: "Access denied" });
    }
    const session = await progressService.recordStudySession({ studentId, sessionType, metadata });
    res.status(201).json(session);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.post("/sessions/:id/end", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const session = await progressService.endStudySession(req.params.id);
    res.json(session);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.post("/flashcards/review", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const { studentId, cardId, deckId, rating } = req.body;
    if (!studentId || !cardId || !deckId || rating === undefined) {
      return res.status(400).json({ error: "studentId, cardId, deckId, and rating required" });
    }
    if (req.user && !isAdmin(req.user) && req.user.sub !== studentId) {
      return res.status(403).json({ error: "Access denied" });
    }
    const review = await progressService.recordFlashcardReview({ studentId, cardId, deckId, rating });
    res.status(201).json(review);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.post("/quizzes/:quizId/submit", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const { studentId, answers } = req.body;
    if (!studentId || !answers) return res.status(400).json({ error: "studentId and answers required" });
    if (req.user && !isAdmin(req.user) && req.user.sub !== studentId) {
      return res.status(403).json({ error: "Access denied" });
    }
    const attempt = await progressService.submitQuizAttempt({ studentId, quizId: req.params.quizId, answers });
    res.status(201).json(attempt);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.post("/resources/view", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const { studentId, resourceId, resourceType } = req.body;
    if (!studentId || !resourceId || !resourceType) {
      return res.status(400).json({ error: "studentId, resourceId, and resourceType required" });
    }
    if (req.user && !isAdmin(req.user) && req.user.sub !== studentId) {
      return res.status(403).json({ error: "Access denied" });
    }
    const view = await progressService.recordResourceView({ studentId, resourceId, resourceType });
    res.status(201).json(view);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.get("/dashboard/:studentId", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    if (req.user && !isAdmin(req.user) && req.user.sub !== req.params.studentId) {
      return res.status(403).json({ error: "Access denied" });
    }
    const dashboard = await progressService.getStudentDashboard(req.params.studentId);
    res.json(dashboard);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

export default router;
