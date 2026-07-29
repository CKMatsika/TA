import { Router } from "express";
import prisma from "../../services/database.js";
import type { AuthenticatedRequest } from "../../middleware/auth-middleware.js";
import { requireAuth } from "../../middleware/auth-middleware.js";
import { assertCanAccessStudent, AuthorizationError, } from "../../services/authorization.js";
import { runCopilotAction, draftLessonPlan, } from "../../services/copilot-service.js";
import { generateSocraticResponse, checkAttempt, getSessionSummary, } from "../../services/socratic-service.js";

const router = Router();

router.post("/copilot/run", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const result = await runCopilotAction(req.body);
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.post("/copilot/draft-lesson", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const lesson = await draftLessonPlan(req.body);
    res.json(lesson);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.post("/homework/socratic-response", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    if (req.body.studentId && req.user) {
      await assertCanAccessStudent(req.user, req.body.studentId);
    }
    const result = await generateSocraticResponse(req.body);
    res.json(result);
  } catch (err) {
    const status = err instanceof AuthorizationError ? (err as AuthorizationError).statusCode : 400;
    res.status(status).json({ error: (err as Error).message });
  }
});

router.post("/homework/check-attempt", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    if (req.body.studentId && req.user) {
      await assertCanAccessStudent(req.user, req.body.studentId);
    }
    const result = await checkAttempt(req.body);
    res.json(result);
  } catch (err) {
    const status = err instanceof AuthorizationError ? (err as AuthorizationError).statusCode : 400;
    res.status(status).json({ error: (err as Error).message });
  }
});

router.get("/homework/sessions/:id/summary", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const session = await prisma.homeworkSession.findUnique({
      where: { id: req.params.id },
      select: { studentId: true },
    });
    if (!session) return res.status(404).json({ error: "Session not found" });
    if (req.user) await assertCanAccessStudent(req.user, session.studentId);
    const summary = await getSessionSummary(req.params.id);
    res.json(summary);
  } catch (err) {
    const status = err instanceof AuthorizationError ? (err as AuthorizationError).statusCode : 400;
    res.status(status).json({ error: (err as Error).message });
  }
});

export default router;
