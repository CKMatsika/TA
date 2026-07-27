import { Router } from "express";
import prisma from "../services/database.js";
import { requireAuth, requireRole, AuthenticatedRequest } from "../middleware/auth-middleware.js";
import {
  createTutorConversation,
  generateTutorResponse,
  getConversationMessages,
  getActiveConversations,
  updateTutorContext,
  logTutorModeEvent,
  logExplanationStyleEvent,
} from "../services/tutor-service.js";
import {
  generatePracticeQuestions,
  recordPracticeAttempt,
  getAdaptiveState,
} from "../services/adaptive-service.js";
import {
  createRevisionPlan,
  getRevisionPlan,
  getActiveRevisionPlans,
  completeRevisionItem,
  assessExamReadiness,
  getExamReadinessHistory,
} from "../services/revision-service.js";
import {
  checkContentQuality,
  getQualityCheck,
} from "../services/content-quality-service.js";
import {
  moderateContent,
  getModerationCase,
  resolveModerationCase,
  getRecentSafetyEvents,
} from "../services/moderation-service.js";
import {
  generateParentGuidance,
  getParentGuidanceReports,
  getParentGuidanceReport,
  markReportAsRead,
  recordParentFeedback,
} from "../services/parent-guidance-service.js";
import {
  createWritingSession,
  getWritingSession,
  getStudentWritingSessions,
  saveDraft,
  generateWritingFeedback,
  updateWritingStage,
} from "../services/writing-service.js";
import {
  runCopilotAction,
  draftLessonPlan,
} from "../services/copilot-service.js";
import {
  generateSocraticResponse,
  checkAttempt,
  getSessionSummary,
} from "../services/socratic-service.js";
import {
  createTemplate,
  createTemplateVersion,
  activateVersion,
  getActiveVersion,
  getTemplateWithVersions,
  listTemplates,
  getTemplateByKey,
} from "../services/prompt-service.js";
import {
  getAllFlags,
  getFlag,
  setFlag,
} from "../services/feature-flag-service.js";
import {
  recordAiUsage,
  getDailyUsage,
  getStudentUsageSummary,
} from "../services/ai/index.js";

const router = Router();

// ═══════════════════════════════════════════════════════════════════════
// TUTOR CONVERSATION ENGINE
// ═══════════════════════════════════════════════════════════════════════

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

    const conversation = await prisma.tutorConversation.findUnique({
      where: { id: req.params.id },
    });
    if (!conversation) return res.status(404).json({ error: "Conversation not found" });

    const result = await generateTutorResponse({
      conversationId: req.params.id,
      studentId: conversation.studentId,
      message,
      mode,
      explanationStyle,
      feature: "tutor",
    });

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

// ═══════════════════════════════════════════════════════════════════════
// PRACTICE QUESTIONS & ADAPTIVE DIFFICULTY
// ═══════════════════════════════════════════════════════════════════════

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

// ═══════════════════════════════════════════════════════════════════════
// REVISION PLANNER
// ═══════════════════════════════════════════════════════════════════════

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

// ═══════════════════════════════════════════════════════════════════════
// EXAM READINESS
// ═══════════════════════════════════════════════════════════════════════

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

// ═══════════════════════════════════════════════════════════════════════
// CONTENT QUALITY CHECKER
// ═══════════════════════════════════════════════════════════════════════

router.post("/quality/check", async (req, res) => {
  try {
    const result = await checkContentQuality(req.body);
    res.status(201).json(result);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.get("/quality/checks/:id", async (req, res) => {
  try {
    const check = await getQualityCheck(req.params.id);
    if (!check) return res.status(404).json({ error: "Check not found" });
    res.json(check);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

// ═══════════════════════════════════════════════════════════════════════
// SAFETY & MODERATION
// ═══════════════════════════════════════════════════════════════════════

router.post("/moderation/check", async (req, res) => {
  try {
    const result = await moderateContent(req.body);
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.get("/moderation/cases/:id", async (req, res) => {
  try {
    const case_ = await getModerationCase(req.params.id);
    if (!case_) return res.status(404).json({ error: "Case not found" });
    res.json(case_);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.patch("/moderation/cases/:id/resolve", requireRole("PLATFORM_ADMIN", "SUPER_ADMIN", "REVIEWER"), async (req, res) => {
  try {
    const { resolution, reviewedBy } = req.body;
    const case_ = await resolveModerationCase(req.params.id, resolution, reviewedBy);
    res.json(case_);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.get("/moderation/safety-events", async (req, res) => {
  try {
    const limit = req.query.limit ? parseInt(req.query.limit as string) : 20;
    const events = await getRecentSafetyEvents(limit);
    res.json(events);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

// ═══════════════════════════════════════════════════════════════════════
// PARENT GUIDANCE
// ═══════════════════════════════════════════════════════════════════════

router.post("/parent-guidance/generate", async (req, res) => {
  try {
    const report = await generateParentGuidance(req.body);
    res.status(201).json(report);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.get("/parent-guidance/reports/:householdId", async (req, res) => {
  try {
    const limit = req.query.limit ? parseInt(req.query.limit as string) : 10;
    const reports = await getParentGuidanceReports(req.params.householdId, limit);
    res.json(reports);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.get("/parent-guidance/report/:id", async (req, res) => {
  try {
    const report = await getParentGuidanceReport(req.params.id);
    if (!report) return res.status(404).json({ error: "Report not found" });
    res.json(report);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.patch("/parent-guidance/report/:id/read", async (req, res) => {
  try {
    const report = await markReportAsRead(req.params.id);
    res.json(report);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.patch("/parent-guidance/report/:id/feedback", async (req, res) => {
  try {
    const { feedback } = req.body;
    const report = await recordParentFeedback(req.params.id, feedback);
    res.json(report);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

// ═══════════════════════════════════════════════════════════════════════
// USAGE TRACKING
// ═══════════════════════════════════════════════════════════════════════

router.get("/usage/daily", async (req, res) => {
  try {
    const feature = req.query.feature as string | undefined;
    const studentId = req.query.studentId as string | undefined;
    const usage = await getDailyUsage(feature, studentId);
    res.json(usage);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.get("/usage/student/:studentId", async (req, res) => {
  try {
    const summary = await getStudentUsageSummary(req.params.studentId);
    res.json(summary);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

// ═══════════════════════════════════════════════════════════════════════
// WRITING SUPPORT
// ═══════════════════════════════════════════════════════════════════════

router.post("/writing/sessions", async (req, res) => {
  try {
    const session = await createWritingSession(req.body);
    res.status(201).json(session);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.get("/writing/sessions/:id", async (req, res) => {
  try {
    const session = await getWritingSession(req.params.id);
    if (!session) return res.status(404).json({ error: "Session not found" });
    res.json(session);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.get("/writing/student/:studentId/sessions", async (req, res) => {
  try {
    const sessions = await getStudentWritingSessions(req.params.studentId);
    res.json(sessions);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.post("/writing/sessions/:id/drafts", async (req, res) => {
  try {
    const draft = await saveDraft({ sessionId: req.params.id, ...req.body });
    res.status(201).json(draft);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.post("/writing/sessions/:id/feedback", async (req, res) => {
  try {
    const { draftVersion, studentId } = req.body;
    if (!draftVersion || !studentId) return res.status(400).json({ error: "draftVersion and studentId required" });
    const feedback = await generateWritingFeedback({ sessionId: req.params.id, studentId, draftVersion });
    res.json(feedback);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.patch("/writing/sessions/:id/stage", async (req, res) => {
  try {
    const { stage } = req.body;
    const session = await updateWritingStage(req.params.id, stage);
    res.json(session);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

// ═══════════════════════════════════════════════════════════════════════
// SUBJECT SPECIALIST COPILOT
// ═══════════════════════════════════════════════════════════════════════

router.post("/copilot/run", async (req, res) => {
  try {
    const result = await runCopilotAction(req.body);
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.post("/copilot/draft-lesson", async (req, res) => {
  try {
    const lesson = await draftLessonPlan(req.body);
    res.json(lesson);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

// ═══════════════════════════════════════════════════════════════════════
// SOCRATIC HOMEWORK SUPPORT
// ═══════════════════════════════════════════════════════════════════════

router.post("/homework/socratic-response", async (req, res) => {
  try {
    const result = await generateSocraticResponse(req.body);
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.post("/homework/check-attempt", async (req, res) => {
  try {
    const result = await checkAttempt(req.body);
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.get("/homework/sessions/:id/summary", async (req, res) => {
  try {
    const summary = await getSessionSummary(req.params.id);
    res.json(summary);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

// ═══════════════════════════════════════════════════════════════════════
// PROMPT TEMPLATES
// ═══════════════════════════════════════════════════════════════════════

router.post("/prompts/templates", requireRole("PLATFORM_ADMIN", "SUPER_ADMIN", "CONTENT_ADMIN"), async (req, res) => {
  try {
    const template = await createTemplate(req.body);
    res.status(201).json(template);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.post("/prompts/templates/:id/versions", requireRole("PLATFORM_ADMIN", "SUPER_ADMIN", "CONTENT_ADMIN"), async (req, res) => {
  try {
    const version = await createTemplateVersion({ templateId: req.params.id, ...req.body });
    res.status(201).json(version);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.post("/prompts/templates/:templateId/versions/:versionId/activate", requireRole("PLATFORM_ADMIN", "SUPER_ADMIN", "CONTENT_ADMIN"), async (req, res) => {
  try {
    const version = await activateVersion(req.params.templateId, req.params.versionId);
    res.json(version);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.get("/prompts/templates/:id", async (req, res) => {
  try {
    const template = await getTemplateWithVersions(req.params.id);
    if (!template) return res.status(404).json({ error: "Template not found" });
    res.json(template);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.get("/prompts/templates", async (req, res) => {
  try {
    const category = req.query.category as string | undefined;
    const templates = await listTemplates(category);
    res.json(templates);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.get("/prompts/by-key/:key", async (req, res) => {
  try {
    const template = await getTemplateByKey(req.params.key);
    if (!template) return res.status(404).json({ error: "Template not found" });
    res.json(template);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.get("/prompts/active/:key", async (req, res) => {
  try {
    const version = await getActiveVersion(req.params.key);
    if (!version) return res.status(404).json({ error: "No active version found" });
    res.json(version);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

// ═══════════════════════════════════════════════════════════════════════
// FEATURE FLAGS
// ═══════════════════════════════════════════════════════════════════════

router.get("/flags", async (_req, res) => {
  try {
    const flags = await getAllFlags();
    res.json(flags);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.get("/flags/:feature", async (req, res) => {
  try {
    const flag = await getFlag(req.params.feature);
    res.json(flag);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.put("/flags/:feature", requireRole("PLATFORM_ADMIN", "SUPER_ADMIN"), async (req, res) => {
  try {
    const flag = await setFlag(req.params.feature, req.body);
    res.json(flag);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

export default router;
