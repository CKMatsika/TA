import { Router, Response } from "express";
import { requireAuth, AuthenticatedRequest } from "../middleware/auth-middleware.js";
import * as events from "../services/learning-intelligence/events.js";
import * as mastery from "../services/learning-intelligence/mastery.js";
import { checkAllDecay, getDecayDue } from "../services/learning-intelligence/decay.js";
import * as recommendations from "../services/learning-intelligence/recommendations.js";
import * as weakTopics from "../services/learning-intelligence/weak-topics.js";
import * as risks from "../services/learning-intelligence/risks.js";
import * as interventions from "../services/learning-intelligence/interventions.js";
import * as insights from "../services/learning-intelligence/insights.js";
import * as parentReports from "../services/learning-intelligence/parent-reports.js";
import * as specialistInsights from "../services/learning-intelligence/specialist-insights.js";
import * as adminOutcomes from "../services/learning-intelligence/admin-outcomes.js";
import * as notif from "../services/learning-intelligence/notifications.js";
import * as jobs from "../services/learning-intelligence/jobs.js";
import prisma from "../services/database.js";

const router = Router();
router.use(requireAuth);

function uid(req: AuthenticatedRequest): string { return req.user!.sub; }

async function resolveStudentId(req: AuthenticatedRequest): Promise<string> {
  const studentId = req.query.studentId as string | undefined;
  if (!studentId) return uid(req);
  if (studentId === uid(req)) return studentId;
  const student = await prisma.studentProfile.findUnique({ where: { id: studentId }, select: { householdId: true } });
  if (!student) throw new Error("Student not found");
  const member = await prisma.parentGuardianProfile.findFirst({
    where: { householdId: student.householdId, userId: uid(req) },
  });
  if (!member) throw new Error("Not authorized to view this student's data");
  return studentId;
}

// ── Learning Events ───────────────────────────────────────────────────

router.post("/events", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const result = await events.recordLearningEvent({ ...req.body, studentId: uid(req) });
    res.status(201).json(result);
  } catch (e: any) {
    res.status(400).json({ error: e.message });
  }
});

router.get("/events", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { eventType, activityType, source, from, to, limit, offset } = req.query as any;
    const result = await events.getLearningEvents(uid(req), {
      eventType, activityType, source, from, to,
      limit: limit ? Number(limit) : undefined,
      offset: offset ? Number(offset) : undefined,
    });
    res.json(result);
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

router.get("/events/stats", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const from = req.query.from ? new Date(req.query.from as string) : new Date(Date.now() - 7 * 86400000);
    const to = req.query.to ? new Date(req.query.to as string) : new Date();
    res.json(await events.getEventStats(uid(req), from, to));
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

// ── Mastery Evidence ──────────────────────────────────────────────────

router.post("/mastery/evidence", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const result = await mastery.recordMasteryEvidence({ ...req.body, studentId: uid(req) });
    res.status(201).json(result);
  } catch (e: any) {
    res.status(400).json({ error: e.message });
  }
});

router.get("/mastery", async (req: AuthenticatedRequest, res: Response) => {
  try {
    res.json(await mastery.getMasterySummary(uid(req)));
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

// ── Mastery Decay ─────────────────────────────────────────────────────

router.get("/mastery/decay-due", async (req: AuthenticatedRequest, res: Response) => {
  try {
    res.json(await getDecayDue(uid(req)));
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

router.post("/mastery/check-decay", async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (req.user!.role !== "PLATFORM_ADMIN" && req.user!.role !== "SUPER_ADMIN") {
      return res.status(403).json({ error: "Admin access required" });
    }
    res.json(await checkAllDecay());
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

router.get("/mastery/:objectiveId", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const m = await mastery.getObjectiveMastery(uid(req), req.params.objectiveId);
    if (!m) return res.status(404).json({ error: "Mastery snapshot not found" });
    res.json(m);
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

router.post("/mastery/calculate/:objectiveId", async (req: AuthenticatedRequest, res: Response) => {
  try {
    res.json(await mastery.calculateMastery(uid(req), req.params.objectiveId));
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

// ── Explainable Recommendations ───────────────────────────────────────

router.get("/recommendations", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { status, priority } = req.query as any;
    res.json(await recommendations.getRecommendations(await resolveStudentId(req), status, priority));
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

router.post("/recommendations/generate", async (req: AuthenticatedRequest, res: Response) => {
  try {
    res.json(await recommendations.generateRecommendations(uid(req)));
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

router.patch("/recommendations/:id/status", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { status, ...feedback } = req.body;
    res.json(await recommendations.updateRecommendationStatus(req.params.id, status, feedback));
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

// ── Weak Topic Detection ──────────────────────────────────────────────

router.get("/weak-topics", async (req: AuthenticatedRequest, res: Response) => {
  try {
    res.json(await weakTopics.getWeakTopics(await resolveStudentId(req)));
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

router.get("/weak-topics/:topicId", async (req: AuthenticatedRequest, res: Response) => {
  try {
    res.json(await weakTopics.getWeakTopicExplanation(uid(req), req.params.topicId));
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

// ── Educational Risk Signals ──────────────────────────────────────────

router.get("/risks", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const resolved = req.query.resolved === "true";
    res.json(await risks.getRiskSignals(uid(req), resolved));
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

router.post("/risks/calculate", async (req: AuthenticatedRequest, res: Response) => {
  try {
    res.json(await risks.calculateRiskSignals(uid(req)));
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

router.post("/risks/:id/resolve", async (req: AuthenticatedRequest, res: Response) => {
  try {
    res.json(await risks.resolveRiskSignal(req.params.id, req.body.reason));
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

// ── Intervention Plans ────────────────────────────────────────────────

router.get("/interventions", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { status } = req.query as any;
    res.json(await interventions.getInterventionPlans(uid(req), status));
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

router.get("/interventions/:id", async (req: AuthenticatedRequest, res: Response) => {
  try {
    res.json(await interventions.getInterventionPlan(req.params.id));
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

router.post("/interventions", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const result = await interventions.createInterventionPlan({ ...req.body, studentId: uid(req) });
    res.status(201).json(result);
  } catch (e: any) {
    res.status(400).json({ error: e.message });
  }
});

router.patch("/interventions/:id/status", async (req: AuthenticatedRequest, res: Response) => {
  try {
    res.json(await interventions.updateInterventionPlanStatus(req.params.id, req.body.status, req.body));
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

router.post("/interventions/:id/tasks", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const result = await interventions.addInterventionTask(req.params.id, req.body);
    res.status(201).json(result);
  } catch (e: any) {
    res.status(400).json({ error: e.message });
  }
});

router.patch("/interventions/tasks/:taskId/status", async (req: AuthenticatedRequest, res: Response) => {
  try {
    res.json(await interventions.updateTaskStatus(req.params.taskId, req.body.status, req.body.completionEvidence));
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

router.post("/interventions/:id/review", async (req: AuthenticatedRequest, res: Response) => {
  try {
    res.json(await interventions.reviewInterventionPlan(req.params.id, req.body));
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

router.patch("/interventions/:id/adjust-time", async (req: AuthenticatedRequest, res: Response) => {
  try {
    res.json(await interventions.adjustPlanTime(req.params.id, req.body.dailyMinutes));
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

// ── Student Learning Insights ─────────────────────────────────────────

router.get("/insights", async (req: AuthenticatedRequest, res: Response) => {
  try {
    res.json(await insights.getLatestInsight(await resolveStudentId(req)));
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

router.get("/insights/history", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const limit = req.query.limit ? Number(req.query.limit) : 10;
    res.json(await insights.getInsightHistory(await resolveStudentId(req), limit));
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

router.post("/insights/generate", async (req: AuthenticatedRequest, res: Response) => {
  try {
    res.status(201).json(await insights.generateStudentInsight(uid(req)));
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

// ── Parent Reports ────────────────────────────────────────────────────

router.get("/parent-reports/:studentId", async (req: AuthenticatedRequest, res: Response) => {
  try {
    res.json(await parentReports.getParentReports(req.user!.sub, req.params.studentId));
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

router.post("/parent-reports/:studentId/generate", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { reportType, periodStart, periodEnd } = req.body;
    const result = await parentReports.generateParentReport(
      req.user!.sub, req.params.studentId, reportType,
      new Date(periodStart), new Date(periodEnd)
    );
    res.status(201).json(result);
  } catch (e: any) {
    res.status(400).json({ error: e.message });
  }
});

router.get("/parent-reports/detail/:reportId", async (req: AuthenticatedRequest, res: Response) => {
  try {
    res.json(await parentReports.getParentReport(req.params.reportId));
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

router.post("/parent-reports/:reportId/regenerate", async (req: AuthenticatedRequest, res: Response) => {
  try {
    res.json(await parentReports.regenerateReport(req.params.reportId));
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

// ── Subject Specialist Insights ───────────────────────────────────────

router.get("/specialist-insights", async (req: AuthenticatedRequest, res: Response) => {
  try {
    res.json(await specialistInsights.getSpecialistInsights(uid(req)));
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

router.get("/specialist-insights/subject/:subjectId", async (req: AuthenticatedRequest, res: Response) => {
  try {
    res.json(await specialistInsights.getSubjectInsights(req.params.subjectId));
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

router.get("/specialist-insights/objective/:objectiveId", async (req: AuthenticatedRequest, res: Response) => {
  try {
    res.json(await specialistInsights.getObjectiveInsights(req.params.objectiveId));
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

// ── Admin Learning Outcomes ───────────────────────────────────────────

router.get("/admin/metrics", async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (req.user!.role !== "PLATFORM_ADMIN" && req.user!.role !== "SUPER_ADMIN") {
      return res.status(403).json({ error: "Admin access required" });
    }
    const { curriculum, programme, level, subject, province, city, school, from, to } = req.query as any;
    res.json(await adminOutcomes.computeAdminMetrics({
      curriculum, programme, level, subject, province, city, school, from, to,
    }));
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

router.get("/admin/cohorts", async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (req.user!.role !== "PLATFORM_ADMIN" && req.user!.role !== "SUPER_ADMIN") {
      return res.status(403).json({ error: "Admin access required" });
    }
    const { dimension, dimensionValue, metricType, from, to } = req.query as any;
    res.json(await adminOutcomes.getCohortMetrics(
      dimension, dimensionValue, metricType,
      from ? new Date(from as string) : undefined,
      to ? new Date(to as string) : undefined,
    ));
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

// ── Cohort Aggregation (Admin) ────────────────────────────────────────

router.post("/admin/aggregate", async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (req.user!.role !== "PLATFORM_ADMIN" && req.user!.role !== "SUPER_ADMIN") {
      return res.status(403).json({ error: "Admin access required" });
    }
    const { dimension, periodStart, periodEnd } = req.body;
    res.json(await adminOutcomes.computeCohortAggregation(
      dimension, new Date(periodStart), new Date(periodEnd)
    ));
  } catch (e: any) {
    res.status(400).json({ error: e.message });
  }
});

// ── Notifications & Preferences ───────────────────────────────────────

router.get("/notifications", async (req: AuthenticatedRequest, res: Response) => {
  try {
    res.json(await notif.getNotifications(uid(req)));
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

router.get("/notification-preferences", async (req: AuthenticatedRequest, res: Response) => {
  try {
    res.json(await notif.getNotificationPreferences(uid(req)));
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

router.put("/notification-preferences/:category/:channel", async (req: AuthenticatedRequest, res: Response) => {
  try {
    res.json(await notif.updateNotificationPreference(uid(req), req.params.category, req.params.channel, req.body));
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

// ── Background Jobs ───────────────────────────────────────────────────

router.get("/jobs/pending", async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (req.user!.role !== "PLATFORM_ADMIN" && req.user!.role !== "SUPER_ADMIN") {
      return res.status(403).json({ error: "Admin access required" });
    }
    res.json(await jobs.getPendingJobs());
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

router.get("/jobs/failed", async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (req.user!.role !== "PLATFORM_ADMIN" && req.user!.role !== "SUPER_ADMIN") {
      return res.status(403).json({ error: "Admin access required" });
    }
    res.json(await jobs.getFailedJobs());
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

router.post("/jobs/:id/retry", async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (req.user!.role !== "PLATFORM_ADMIN" && req.user!.role !== "SUPER_ADMIN") {
      return res.status(403).json({ error: "Admin access required" });
    }
    res.json(await jobs.retryJob(req.params.id));
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

export default router;
