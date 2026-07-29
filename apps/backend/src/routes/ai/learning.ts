import { Router } from "express";
import prisma from "../../services/database.js";
import type { AuthenticatedRequest } from "../../middleware/auth-middleware.js";
import { requireAuth } from "../../middleware/auth-middleware.js";
import { assertCanAccessStudent, assertCanAccessConversation, assertCanAccessRevisionPlan, AuthorizationError, } from "../../services/authorization.js";
import { createTutorConversation, generateTutorResponse, getConversationMessages, getActiveConversations, updateTutorContext, logTutorModeEvent, logExplanationStyleEvent, } from "../../services/tutor-service.js";
import { generatePracticeQuestions, recordPracticeAttempt, getAdaptiveState, } from "../../services/adaptive-service.js";
import { createRevisionPlan, getRevisionPlan, getActiveRevisionPlans, completeRevisionItem, assessExamReadiness, getExamReadinessHistory, } from "../../services/revision-service.js";

const router = Router();

router.post("/tutor/conversations", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    if (req.body.studentId && req.user) {
      await assertCanAccessStudent(req.user, req.body.studentId);
    }
    const conversation = await createTutorConversation(req.body);
    res.status(201).json(conversation);
  } catch (err) {
    const status = err instanceof AuthorizationError ? (err as AuthorizationError).statusCode : 400;
    res.status(status).json({ error: (err as Error).message });
  }
});

router.get("/tutor/conversations/active/:studentId", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    if (req.user) await assertCanAccessStudent(req.user, req.params.studentId);
    const conversations = await getActiveConversations(req.params.studentId);
    res.json(conversations);
  } catch (err) {
    const status = err instanceof AuthorizationError ? (err as AuthorizationError).statusCode : 400;
    res.status(status).json({ error: (err as Error).message });
  }
});

router.get("/tutor/conversations/:id/messages", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    if (req.user) await assertCanAccessConversation(req.user, req.params.id);
    const limit = req.query.limit ? parseInt(req.query.limit as string) : 20;
    const messages = await getConversationMessages(req.params.id, limit);
    res.json(messages);
  } catch (err) {
    const status = err instanceof AuthorizationError ? (err as AuthorizationError).statusCode : 400;
    res.status(status).json({ error: (err as Error).message });
  }
});

router.post("/tutor/conversations/:id/chat", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    if (req.user) await assertCanAccessConversation(req.user, req.params.id);
    const { message, mode, explanationStyle } = req.body;
    if (!message) return res.status(400).json({ error: "message is required" });
    const conversation = await prisma.tutorConversation.findUnique({ where: { id: req.params.id } });
    if (!conversation) return res.status(404).json({ error: "Conversation not found" });
    const result = await generateTutorResponse({ conversationId: req.params.id, studentId: conversation.studentId, message, mode, explanationStyle, feature: "tutor" });
    res.json(result);
  } catch (err) {
    const status = err instanceof AuthorizationError ? (err as AuthorizationError).statusCode : 400;
    res.status(status).json({ error: (err as Error).message });
  }
});

router.patch("/tutor/conversations/:id/context", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    if (req.user) await assertCanAccessConversation(req.user, req.params.id);
    await updateTutorContext(req.params.id, req.body);
    res.json({ ok: true });
  } catch (err) {
    const status = err instanceof AuthorizationError ? (err as AuthorizationError).statusCode : 400;
    res.status(status).json({ error: (err as Error).message });
  }
});

router.post("/tutor/mode-events", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const event = await logTutorModeEvent(req.body);
    res.status(201).json(event);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.post("/tutor/style-events", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const event = await logExplanationStyleEvent(req.body);
    res.status(201).json(event);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.post("/practice/generate", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    if (req.body.studentId && req.user) {
      await assertCanAccessStudent(req.user, req.body.studentId);
    }
    const questions = await generatePracticeQuestions(req.body);
    res.status(201).json(questions);
  } catch (err) {
    const status = err instanceof AuthorizationError ? (err as AuthorizationError).statusCode : 400;
    res.status(status).json({ error: (err as Error).message });
  }
});

router.post("/practice/attempts", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    if (req.body.studentId && req.user) {
      await assertCanAccessStudent(req.user, req.body.studentId);
    }
    const attempt = await recordPracticeAttempt(req.body);
    res.status(201).json(attempt);
  } catch (err) {
    const status = err instanceof AuthorizationError ? (err as AuthorizationError).statusCode : 400;
    res.status(status).json({ error: (err as Error).message });
  }
});

router.get("/adaptive/state/:studentId", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    if (req.user) await assertCanAccessStudent(req.user, req.params.studentId);
    const state = await getAdaptiveState(req.params.studentId);
    if (!state) return res.json({ currentBand: "DEVELOPING", currentScore: 0 });
    res.json(state);
  } catch (err) {
    const status = err instanceof AuthorizationError ? (err as AuthorizationError).statusCode : 400;
    res.status(status).json({ error: (err as Error).message });
  }
});

router.post("/revision/plans", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    if (req.body.studentId && req.user) {
      await assertCanAccessStudent(req.user, req.body.studentId);
    }
    const plan = await createRevisionPlan(req.body);
    res.status(201).json(plan);
  } catch (err) {
    const status = err instanceof AuthorizationError ? (err as AuthorizationError).statusCode : 400;
    res.status(status).json({ error: (err as Error).message });
  }
});

router.get("/revision/plans/:id", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    if (req.user) await assertCanAccessRevisionPlan(req.user, req.params.id);
    const plan = await getRevisionPlan(req.params.id);
    if (!plan) return res.status(404).json({ error: "Plan not found" });
    res.json(plan);
  } catch (err) {
    const status = err instanceof AuthorizationError ? (err as AuthorizationError).statusCode : 400;
    res.status(status).json({ error: (err as Error).message });
  }
});

router.get("/revision/plans/active/:studentId", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    if (req.user) await assertCanAccessStudent(req.user, req.params.studentId);
    const plans = await getActiveRevisionPlans(req.params.studentId);
    res.json(plans);
  } catch (err) {
    const status = err instanceof AuthorizationError ? (err as AuthorizationError).statusCode : 400;
    res.status(status).json({ error: (err as Error).message });
  }
});

router.patch("/revision/items/:id/complete", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const item = await prisma.revisionPlanItem.findUnique({
      where: { id: req.params.id },
      include: { plan: { select: { studentId: true } } },
    });
    if (!item) return res.status(404).json({ error: "Item not found" });
    if (req.user) await assertCanAccessStudent(req.user, item.plan.studentId);
    const updated = await completeRevisionItem(req.params.id);
    res.json(updated);
  } catch (err) {
    const status = err instanceof AuthorizationError ? (err as AuthorizationError).statusCode : 400;
    res.status(status).json({ error: (err as Error).message });
  }
});

router.post("/exam-readiness/assess/:studentId/:subjectId", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    if (req.user) await assertCanAccessStudent(req.user, req.params.studentId);
    const result = await assessExamReadiness(req.params.studentId, req.params.subjectId);
    res.json(result);
  } catch (err) {
    const status = err instanceof AuthorizationError ? (err as AuthorizationError).statusCode : 400;
    res.status(status).json({ error: (err as Error).message });
  }
});

router.get("/exam-readiness/history/:studentId", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    if (req.user) await assertCanAccessStudent(req.user, req.params.studentId);
    const subjectId = req.query.subjectId as string | undefined;
    const history = await getExamReadinessHistory(req.params.studentId, subjectId);
    res.json(history);
  } catch (err) {
    const status = err instanceof AuthorizationError ? (err as AuthorizationError).statusCode : 400;
    res.status(status).json({ error: (err as Error).message });
  }
});

export default router;
