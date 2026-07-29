import { Router } from "express";
import type { AuthenticatedRequest } from "../../middleware/auth-middleware.js";
import { requireAuth } from "../../middleware/auth-middleware.js";
import { assertCanAccessStudent, assertCanAccessWritingSession, AuthorizationError, } from "../../services/authorization.js";
import { createWritingSession, getWritingSession, getStudentWritingSessions, saveDraft, generateWritingFeedback, updateWritingStage, } from "../../services/writing-service.js";

const router = Router();

router.post("/sessions", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    if (req.body.studentId && req.user) {
      await assertCanAccessStudent(req.user, req.body.studentId);
    }
    const session = await createWritingSession(req.body);
    res.status(201).json(session);
  } catch (err) {
    const status = err instanceof AuthorizationError ? (err as AuthorizationError).statusCode : 400;
    res.status(status).json({ error: (err as Error).message });
  }
});

router.get("/sessions/:id", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    if (req.user) await assertCanAccessWritingSession(req.user, req.params.id);
    const session = await getWritingSession(req.params.id);
    if (!session) return res.status(404).json({ error: "Session not found" });
    res.json(session);
  } catch (err) {
    const status = err instanceof AuthorizationError ? (err as AuthorizationError).statusCode : 400;
    res.status(status).json({ error: (err as Error).message });
  }
});

router.get("/student/:studentId/sessions", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    if (req.user) await assertCanAccessStudent(req.user, req.params.studentId);
    const sessions = await getStudentWritingSessions(req.params.studentId);
    res.json(sessions);
  } catch (err) {
    const status = err instanceof AuthorizationError ? (err as AuthorizationError).statusCode : 400;
    res.status(status).json({ error: (err as Error).message });
  }
});

router.post("/sessions/:id/drafts", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    if (req.user) await assertCanAccessWritingSession(req.user, req.params.id);
    const draft = await saveDraft({ sessionId: req.params.id, ...req.body });
    res.status(201).json(draft);
  } catch (err) {
    const status = err instanceof AuthorizationError ? (err as AuthorizationError).statusCode : 400;
    res.status(status).json({ error: (err as Error).message });
  }
});

router.post("/sessions/:id/feedback", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    if (req.user) await assertCanAccessWritingSession(req.user, req.params.id);
    const { draftVersion, studentId } = req.body;
    if (!draftVersion || !studentId) return res.status(400).json({ error: "draftVersion and studentId required" });
    if (req.user) await assertCanAccessStudent(req.user, studentId);
    const feedback = await generateWritingFeedback({ sessionId: req.params.id, studentId, draftVersion });
    res.json(feedback);
  } catch (err) {
    const status = err instanceof AuthorizationError ? (err as AuthorizationError).statusCode : 400;
    res.status(status).json({ error: (err as Error).message });
  }
});

router.patch("/sessions/:id/stage", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    if (req.user) await assertCanAccessWritingSession(req.user, req.params.id);
    const { stage } = req.body;
    const session = await updateWritingStage(req.params.id, stage);
    res.json(session);
  } catch (err) {
    const status = err instanceof AuthorizationError ? (err as AuthorizationError).statusCode : 400;
    res.status(status).json({ error: (err as Error).message });
  }
});

export default router;
