import { Router, Response } from "express";
import { requireAuth, requireRole, AuthenticatedRequest } from "../middleware/auth-middleware.js";
import * as studio from "../services/content-studio.js";
import * as curriculum from "../services/curriculum-repository.js";
import prisma from "../services/database.js";

const router = Router();

router.use(requireAuth);
router.use(requireRole("SUBJECT_SPECIALIST", "CONTENT_ADMIN", "PLATFORM_ADMIN", "SUPER_ADMIN", "REVIEWER", "PUBLISHER"));

function uid(req: AuthenticatedRequest): string { return req.user!.sub; }

function requireReviewer(req: AuthenticatedRequest, res: Response, next: any) {
  const role = req.user?.role;
  if (!role || !["REVIEWER", "CONTENT_ADMIN", "PLATFORM_ADMIN", "SUPER_ADMIN"].includes(role)) {
    return res.status(403).json({ error: "Only reviewers can perform this action" });
  }
  next();
}

function requirePublisher(req: AuthenticatedRequest, res: Response, next: any) {
  const role = req.user?.role;
  if (!role || !["PUBLISHER", "CONTENT_ADMIN", "PLATFORM_ADMIN", "SUPER_ADMIN"].includes(role)) {
    return res.status(403).json({ error: "Only publishers can perform this action" });
  }
  next();
}

// ── Dashboard ──────────────────────────────────────────────────────────

router.get("/dashboard", async (req: AuthenticatedRequest, res: Response) => {
  try { res.json(await studio.getDashboardStats(uid(req))); }
  catch (e: any) { res.status(500).json({ error: e.message }); }
});

router.get("/activity", async (req: AuthenticatedRequest, res: Response) => {
  try { res.json(await studio.getRecentActivity(uid(req), parseInt(req.query.limit as string) || 20)); }
  catch (e: any) { res.status(500).json({ error: e.message }); }
});

router.get("/content/:status", async (req: AuthenticatedRequest, res: Response) => {
  try {
    res.json(await studio.getContentByStatus(req.params.status, uid(req), parseInt(req.query.page as string) || 1));
  } catch (e: any) { res.status(500).json({ error: e.message }); }
});

// ── Lessons CRUD ──────────────────────────────────────────────────────

router.post("/lessons", async (req: AuthenticatedRequest, res: Response) => {
  try { res.status(201).json(await studio.createLesson({ ...req.body, createdById: uid(req) })); }
  catch (e: any) { res.status(400).json({ error: e.message }); }
});

router.get("/lessons/:id", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const lesson = await studio.getLesson(req.params.id);
    if (!lesson) return res.status(404).json({ error: "Not found" });
    res.json(lesson);
  } catch (e: any) { res.status(500).json({ error: e.message }); }
});

router.put("/lessons/:id", async (req: AuthenticatedRequest, res: Response) => {
  try { res.json(await studio.updateLesson(req.params.id, req.body, uid(req))); }
  catch (e: any) { res.status(400).json({ error: e.message }); }
});

router.delete("/lessons/:id", async (req: AuthenticatedRequest, res: Response) => {
  try { await studio.deleteLesson(req.params.id, uid(req)); res.json({ success: true }); }
  catch (e: any) { res.status(500).json({ error: e.message }); }
});

// ── Sources ────────────────────────────────────────────────────────────

router.post("/sources", async (req: AuthenticatedRequest, res: Response) => {
  try { res.status(201).json(await studio.createSource({ ...req.body, ownerId: uid(req) })); }
  catch (e: any) { res.status(400).json({ error: e.message }); }
});

router.get("/sources", async (req: AuthenticatedRequest, res: Response) => {
  try {
    res.json(await studio.listSources({
      subjectId: req.query.subjectId as string, approvalStatus: req.query.approvalStatus as string,
      search: req.query.search as string, page: parseInt(req.query.page as string) || 1,
    }));
  } catch (e: any) { res.status(500).json({ error: e.message }); }
});

// ── AI Generation ─────────────────────────────────────────────────────

router.post("/generate/:type", async (req: AuthenticatedRequest, res: Response) => {
  const valid = ["lesson-outline","lesson-summary","detailed-lesson","teacher-notes","student-notes","worked-examples","exercises","beginner-quiz","intermediate-quiz","advanced-quiz","flashcards","mindmap-structure","revision-notes","practical-activities","homework","extension-work","assessment-rubric","video-script","audio-script","transcript","learning-objectives","key-vocabulary","common-misconceptions","learning-outcomes"];
  if (!valid.includes(req.params.type)) {
    return res.status(400).json({ error: `Invalid type. Valid: ${valid.join(", ")}` });
  }
  try {
    const { defaultRegistry } = await import("../services/ai/provider-registry.js");
    const type = req.params.type;
    const prompt = `You are an AI curriculum content generator for the Zimbabwe education system.
Generate a "${type}" for the lesson titled "${req.body.title}".
Subject: ${req.body.subject || ""}. Topic: ${req.body.topic || ""}.
Objectives: ${JSON.stringify(req.body.objectives || [])}.
Sources: ${JSON.stringify(req.body.sourceIds || [])}.

Structured template for "${type}":
${type === "lesson-outline" ? `{
  "title": "...", "duration": "X minutes", "objectives": ["..."],
  "materials": ["..."], "introduction": "...", "mainActivity": "...",
  "assessment": "...", "homework": "..."
}` : type === "lesson-summary" ? `{
  "summary": "...", "keyTakeaways": ["..."], "vocabulary": ["..."]
}` : type === "detailed-lesson" ? `{
  "sections": [{"heading": "...", "content": "...", "examples": ["..."]}],
  "duration": "X minutes"
}` : type === "worked-examples" ? `{
  "examples": [{"problem": "...", "solution": "...", "explanation": "..."}]
}` : type === "exercises" ? `{
  "exercises": [{"question": "...", "type": "multiple-choice|short-answer|essay", "answer": "...", "difficulty": "beginner|intermediate|advanced"}]
}` : type === "beginner-quiz" || type === "intermediate-quiz" || type === "advanced-quiz" ? `{
  "questions": [{"question": "...", "options": ["..."], "correctIndex": 0, "explanation": "..."}]
}` : type === "flashcards" ? `{
  "cards": [{"front": "...", "back": "..."}]
}` : type === "mindmap-structure" ? `{
  "centralConcept": "...", "branches": [{"label": "...", "children": ["..."]}]
}` : type === "assessment-rubric" ? `{
  "criteria": [{"name": "...", "excellent": "...", "good": "...", "fair": "...", "poor": "..."}]
}` : `{
  "content": "..."
}`}

Return ONLY valid JSON matching this template. No markdown, no code fences.`;
    const result = await defaultRegistry.chat([{ role: "user", content: prompt }]);
    const parsed = JSON.parse(result.content);
    res.json({ type, result: parsed });
  } catch (e: any) { res.status(500).json({ error: e.message }); }
});

// ── Sections ─────────────────────────────────────────────────────────

router.post("/lessons/:id/sections", async (req: AuthenticatedRequest, res: Response) => {
  try { res.status(201).json(await studio.upsertSection(req.params.id, req.body)); }
  catch (e: any) { res.status(400).json({ error: e.message }); }
});

router.delete("/sections/:id", async (req: AuthenticatedRequest, res: Response) => {
  try { await studio.deleteSection(req.params.id); res.json({ success: true }); }
  catch (e: any) { res.status(500).json({ error: e.message }); }
});

router.put("/lessons/:id/sections/reorder", async (req: AuthenticatedRequest, res: Response) => {
  try { await studio.reorderSections(req.params.id, req.body.sectionIds); res.json({ success: true }); }
  catch (e: any) { res.status(400).json({ error: e.message }); }
});

// ── Media ─────────────────────────────────────────────────────────────

router.post("/media", async (req: AuthenticatedRequest, res: Response) => {
  try { res.status(201).json(await studio.createMediaAsset({ ...req.body, uploadedById: uid(req) })); }
  catch (e: any) { res.status(400).json({ error: e.message }); }
});

router.get("/media", async (req: AuthenticatedRequest, res: Response) => {
  try {
    res.json(await studio.listMediaAssets({
      mediaType: req.query.mediaType as string, approvalStatus: req.query.approvalStatus as string,
      search: req.query.search as string, page: parseInt(req.query.page as string) || 1,
    }));
  } catch (e: any) { res.status(500).json({ error: e.message }); }
});

// ── Review ───────────────────────────────────────────────────────────

router.post("/lessons/:id/submit", async (req: AuthenticatedRequest, res: Response) => {
  try { res.json(await studio.submitForReview(req.params.id, uid(req), req.body.assigneeIds)); }
  catch (e: any) { res.status(400).json({ error: e.message }); }
});

router.post("/lessons/:id/reviews", requireReviewer, async (req: AuthenticatedRequest, res: Response) => {
  try {
    res.status(201).json(await studio.addReview({ ...req.body, lessonId: req.params.id, reviewerId: uid(req) }));
  } catch (e: any) { res.status(400).json({ error: e.message }); }
});

router.get("/review-queue", async (req: AuthenticatedRequest, res: Response) => {
  try {
    res.json(await studio.getReviewQueue({
      reviewType: req.query.reviewType as string, reviewerId: req.query.reviewerId as string,
      page: parseInt(req.query.page as string) || 1,
    }));
  } catch (e: any) { res.status(500).json({ error: e.message }); }
});

router.post("/lessons/:id/assign-reviewers", requireReviewer, async (req: AuthenticatedRequest, res: Response) => {
  try {
    res.json(await studio.assignReviewers(req.params.id, req.body.reviewerIds, req.body.reviewType || "PEER_REVIEW", uid(req)));
  } catch (e: any) { res.status(400).json({ error: e.message }); }
});

// ── Versions ──────────────────────────────────────────────────────────

router.get("/lessons/:id/versions", async (req: AuthenticatedRequest, res: Response) => {
  try { res.json(await studio.getVersionHistory(req.params.id)); }
  catch (e: any) { res.status(500).json({ error: e.message }); }
});

router.post("/lessons/:id/rollback/:version", async (req: AuthenticatedRequest, res: Response) => {
  try { res.json(await studio.rollbackToVersion(req.params.id, parseInt(req.params.version), uid(req))); }
  catch (e: any) { res.status(400).json({ error: e.message }); }
});

router.get("/lessons/:id/compare", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const v1 = parseInt(req.query.v1 as string);
    const v2 = parseInt(req.query.v2 as string);
    if (!v1 || !v2) return res.status(400).json({ error: "v1 and v2 query params required" });
    res.json(await studio.compareVersions(req.params.id, v1, v2));
  } catch (e: any) { res.status(400).json({ error: e.message }); }
});

// ── Publishing ───────────────────────────────────────────────────────

router.post("/publishing-queue", async (req: AuthenticatedRequest, res: Response) => {
  try { res.status(201).json(await studio.addToPublishingQueue({ ...req.body, userId: uid(req) })); }
  catch (e: any) { res.status(400).json({ error: e.message }); }
});

router.get("/publishing-queue", async (req: AuthenticatedRequest, res: Response) => {
  try {
    res.json(await studio.getPublishingQueue({ status: req.query.status as string, page: parseInt(req.query.page as string) || 1 }));
  } catch (e: any) { res.status(500).json({ error: e.message }); }
});

router.post("/lessons/:id/publish", requirePublisher, async (req: AuthenticatedRequest, res: Response) => {
  try { res.json(await studio.publishLesson(req.params.id, uid(req))); }
  catch (e: any) { res.status(400).json({ error: e.message }); }
});

router.post("/publishing-queue/process", requirePublisher, async (_req: AuthenticatedRequest, res: Response) => {
  try { res.json(await studio.processPublishingQueue()); }
  catch (e: any) { res.status(500).json({ error: e.message }); }
});

router.post("/pilot-programs", async (req: AuthenticatedRequest, res: Response) => {
  try { res.status(201).json(await studio.createPilotProgram(req.body)); }
  catch (e: any) { res.status(400).json({ error: e.message }); }
});

router.get("/pilot-programs", async (_req: AuthenticatedRequest, res: Response) => {
  try { res.json(await studio.listPilotPrograms()); }
  catch (e: any) { res.status(500).json({ error: e.message }); }
});

// ── Analytics ─────────────────────────────────────────────────────────

router.post("/analytics/events", async (req: AuthenticatedRequest, res: Response) => {
  try { res.status(201).json(await studio.recordAnalyticsEvent(req.body)); }
  catch (e: any) { res.status(400).json({ error: e.message }); }
});

router.post("/analytics/lessons/:id/aggregate", async (req: AuthenticatedRequest, res: Response) => {
  try { await studio.aggregateLessonAnalytics(req.params.id); res.json({ success: true }); }
  catch (e: any) { res.status(400).json({ error: e.message }); }
});

router.get("/analytics/lessons/:id", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const ps = req.query.periodStart ? new Date(req.query.periodStart as string) : undefined;
    const pe = req.query.periodEnd ? new Date(req.query.periodEnd as string) : undefined;
    res.json(await studio.getLessonAnalytics(req.params.id, ps, pe));
  } catch (e: any) { res.status(500).json({ error: e.message }); }
});

router.get("/analytics/lessons/:id/summary", async (req: AuthenticatedRequest, res: Response) => {
  try { res.json(await studio.getContentAnalyticsSummary(req.params.id)); }
  catch (e: any) { res.status(500).json({ error: e.message }); }
});

// ── Search ───────────────────────────────────────────────────────────

router.get("/search", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const q = req.query.q as string;
    if (!q) return res.status(400).json({ error: "Query required" });
    res.json(await studio.searchContent({
      query: q, entityType: req.query.entityType as string,
      locale: req.query.locale as string, status: req.query.status as string,
      page: parseInt(req.query.page as string) || 1,
    }));
  } catch (e: any) { res.status(500).json({ error: e.message }); }
});

// ── Quality ──────────────────────────────────────────────────────────

router.get("/quality-checks", async (_req: AuthenticatedRequest, res: Response) => {
  try { res.json(await studio.getQualityCheckConfigs()); }
  catch (e: any) { res.status(500).json({ error: e.message }); }
});

router.put("/quality-checks/:id", async (req: AuthenticatedRequest, res: Response) => {
  try { res.json(await studio.updateQualityCheckConfig(req.params.id, req.body)); }
  catch (e: any) { res.status(400).json({ error: e.message }); }
});

router.post("/lessons/:id/run-quality-checks", async (req: AuthenticatedRequest, res: Response) => {
  try { res.json(await studio.runQualityChecks(req.params.id)); }
  catch (e: any) { res.status(400).json({ error: e.message }); }
});

// ── AI Improvements ──────────────────────────────────────────────────

router.post("/lessons/:id/improvements", async (req: AuthenticatedRequest, res: Response) => {
  try { res.status(201).json(await studio.addImprovementSuggestion({ ...req.body, lessonId: req.params.id })); }
  catch (e: any) { res.status(400).json({ error: e.message }); }
});

router.post("/lessons/:id/generate-improvements", async (req: AuthenticatedRequest, res: Response) => {
  try { res.json(await studio.generateImprovements(req.params.id)); }
  catch (e: any) { res.status(400).json({ error: e.message }); }
});

router.get("/lessons/:id/improvements", async (req: AuthenticatedRequest, res: Response) => {
  try { res.json(await studio.getImprovementSuggestions(req.params.id)); }
  catch (e: any) { res.status(500).json({ error: e.message }); }
});

router.post("/improvements/:id/apply", async (req: AuthenticatedRequest, res: Response) => {
  try { res.json(await studio.applyImprovement(req.params.id)); }
  catch (e: any) { res.status(400).json({ error: e.message }); }
});

// ── Templates ────────────────────────────────────────────────────────

router.post("/templates", async (req: AuthenticatedRequest, res: Response) => {
  try { res.status(201).json(await studio.createTemplate({ ...req.body, createdById: uid(req) })); }
  catch (e: any) { res.status(400).json({ error: e.message }); }
});

router.get("/templates", async (req: AuthenticatedRequest, res: Response) => {
  try {
    res.json(await studio.listTemplates({ category: req.query.category as string, page: parseInt(req.query.page as string) || 1 }));
  } catch (e: any) { res.status(500).json({ error: e.message }); }
});

// ── Accessibility ────────────────────────────────────────────────────

router.post("/lessons/:id/validate-accessibility", async (req: AuthenticatedRequest, res: Response) => {
  try { res.json(await studio.validateAccessibility(req.params.id)); }
  catch (e: any) { res.status(400).json({ error: e.message }); }
});

// ── Notifications ─────────────────────────────────────────────────────

router.get("/notifications", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const unread = req.query.unread === "true";
    res.json(await studio.getNotifications(uid(req), unread));
  } catch (e: any) { res.status(500).json({ error: e.message }); }
});

router.post("/notifications/:id/read", async (req: AuthenticatedRequest, res: Response) => {
  try { res.json(await studio.markNotificationRead(req.params.id)); }
  catch (e: any) { res.status(400).json({ error: e.message }); }
});

// ── Content Standards ────────────────────────────────────────────────

router.get("/content-standards", async (_req: AuthenticatedRequest, res: Response) => {
  try { res.json(await studio.getContentStandards()); }
  catch (e: any) { res.status(500).json({ error: e.message }); }
});

router.post("/lessons/:id/validate-standards", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const lesson = await studio.getLesson(req.params.id);
    if (!lesson) return res.status(404).json({ error: "Not found" });
    res.json(await studio.validateLessonStandards(lesson));
  } catch (e: any) { res.status(500).json({ error: e.message }); }
});

// ── Localization ─────────────────────────────────────────────────────

router.post("/lessons/:id/translations", async (req: AuthenticatedRequest, res: Response) => {
  try { res.status(201).json(await studio.createTranslation({ ...req.body, lessonId: req.params.id })); }
  catch (e: any) { res.status(400).json({ error: e.message }); }
});

router.get("/lessons/:id/translations", async (req: AuthenticatedRequest, res: Response) => {
  try { res.json(await studio.getTranslations(req.params.id)); }
  catch (e: any) { res.status(500).json({ error: e.message }); }
});

// ── Audit ────────────────────────────────────────────────────────────

router.get("/audit", async (req: AuthenticatedRequest, res: Response) => {
  try {
    res.json(await studio.getAuditTrail({
      entityType: req.query.entityType as string, entityId: req.query.entityId as string,
      userId: req.query.userId as string, action: req.query.action as string,
      page: parseInt(req.query.page as string) || 1,
    }));
  } catch (e: any) { res.status(500).json({ error: e.message }); }
});

// ── Curriculum Browse ───────────────────────────────────────────────────

router.get("/curriculum/authorities", async (_req: AuthenticatedRequest, res: Response) => {
  try { res.json(await curriculum.listCurricula()); }
  catch (e: any) { res.status(500).json({ error: e.message }); }
});

router.get("/curriculum/tree", async (req: AuthenticatedRequest, res: Response) => {
  try { res.json(await curriculum.getFullCurriculumTree(req.query.educationLevelId as string)); }
  catch (e: any) { res.status(500).json({ error: e.message }); }
});

router.get("/curriculum/subjects", async (req: AuthenticatedRequest, res: Response) => {
  try { res.json(await curriculum.listSubjects(req.query.gradeLevelId as string, req.query.curriculumId as string)); }
  catch (e: any) { res.status(500).json({ error: e.message }); }
});

router.get("/curriculum/units/:subjectId", async (req: AuthenticatedRequest, res: Response) => {
  try { res.json(await curriculum.listUnits(req.params.subjectId)); }
  catch (e: any) { res.status(500).json({ error: e.message }); }
});

router.get("/curriculum/topics/:unitId", async (req: AuthenticatedRequest, res: Response) => {
  try { res.json(await curriculum.listTopics(req.params.unitId)); }
  catch (e: any) { res.status(500).json({ error: e.message }); }
});

export default router;
