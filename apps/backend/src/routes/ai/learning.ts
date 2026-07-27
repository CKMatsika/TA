import { Router } from "express";
import prisma from "../../services/database.js";
import { createTutorConversation, generateTutorResponse, getConversationMessages, getActiveConversations, updateTutorContext, logTutorModeEvent, logExplanationStyleEvent, } from "../../services/tutor-service.js";
import { generatePracticeQuestions, recordPracticeAttempt, getAdaptiveState, } from "../../services/adaptive-service.js";
import { createRevisionPlan, getRevisionPlan, getActiveRevisionPlans, completeRevisionItem, assessExamReadiness, getExamReadinessHistory, } from "../../services/revision-service.js";

const router = Router();

router.post("/tutor/conversations", async (req, res) => {
  try {
    const conversation = await createTutorConversation(req.body);
    res.status(201).json(conversation);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.get("/tutor/conversations/active/:studentId", async (req, res) => {
  try {
    const conversations = await getActiveConversations(req.params.studentId);
    res.json(conversations);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.get("/tutor/conversations/:id/messages", async (req, res) => {
  try {
    const limit = req.query.limit ? parseInt(req.query.limit as string) : 20;
    const messages = await getConversationMessages(req.params.id, limit);
    res.json(messages);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.post("/tutor/conversations/:id/chat", async (req, res) => {
  try {
    const { message, mode, explanationStyle } = req.body;
    if (!message) return res.status(400).json({ error: "message is required" });
    const conversation = await prisma.tutorConversation.findUnique({ where: { id: req.params.id } });
    if (!conversation) return res.status(404).json({ error: "Conversation not found" });
    const result = await generateTutorResponse({ conversationId: req.params.id, studentId: conversation.studentId, message, mode, explanationStyle, feature: "tutor" });
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.patch("/tutor/conversations/:id/context", async (req, res) => {
  try {
    await updateTutorContext(req.params.id, req.body);
    res.json({ ok: true });
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.post("/tutor/mode-events", async (req, res) => {
  try {
    const event = await logTutorModeEvent(req.body);
    res.status(201).json(event);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.post("/tutor/style-events", async (req, res) => {
  try {
    const event = await logExplanationStyleEvent(req.body);
    res.status(201).json(event);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.post("/practice/generate", async (req, res) => {
  try {
    const questions = await generatePracticeQuestions(req.body);
    res.status(201).json(questions);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.post("/practice/attempts", async (req, res) => {
  try {
    const attempt = await recordPracticeAttempt(req.body);
    res.status(201).json(attempt);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.get("/adaptive/state/:studentId", async (req, res) => {
  try {
    const state = await getAdaptiveState(req.params.studentId);
    if (!state) return res.json({ currentBand: "DEVELOPING", currentScore: 0 });
    res.json(state);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.post("/revision/plans", async (req, res) => {
  try {
    const plan = await createRevisionPlan(req.body);
    res.status(201).json(plan);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.get("/revision/plans/:id", async (req, res) => {
  try {
    const plan = await getRevisionPlan(req.params.id);
    if (!plan) return res.status(404).json({ error: "Plan not found" });
    res.json(plan);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.get("/revision/plans/active/:studentId", async (req, res) => {
  try {
    const plans = await getActiveRevisionPlans(req.params.studentId);
    res.json(plans);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.patch("/revision/items/:id/complete", async (req, res) => {
  try {
    const item = await completeRevisionItem(req.params.id);
    res.json(item);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.post("/exam-readiness/assess/:studentId/:subjectId", async (req, res) => {
  try {
    const result = await assessExamReadiness(req.params.studentId, req.params.subjectId);
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.get("/exam-readiness/history/:studentId", async (req, res) => {
  try {
    const subjectId = req.query.subjectId as string | undefined;
    const history = await getExamReadinessHistory(req.params.studentId, subjectId);
    res.json(history);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

export default router;
