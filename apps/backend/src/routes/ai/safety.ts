import { Router } from "express";
import type { AuthenticatedRequest } from "../../middleware/auth-middleware.js";
import { requireAuth } from "../../middleware/auth-middleware.js";
import { assertCanAccessHousehold, assertCanAccessParentGuidanceReport, assertCanAccessModerationCase, AuthorizationError, } from "../../services/authorization.js";
import { checkContentQuality, getQualityCheck, } from "../../services/content-quality-service.js";
import { moderateContent, getModerationCase, getRecentSafetyEvents, } from "../../services/moderation-service.js";
import { generateParentGuidance, getParentGuidanceReports, getParentGuidanceReport, markReportAsRead, recordParentFeedback, } from "../../services/parent-guidance-service.js";

const router = Router();

router.post("/quality/check", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const result = await checkContentQuality(req.body);
    res.status(201).json(result);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.get("/quality/checks/:id", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const check = await getQualityCheck(req.params.id);
    if (!check) return res.status(404).json({ error: "Check not found" });
    res.json(check);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.post("/moderation/check", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const result = await moderateContent(req.body);
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.get("/moderation/cases/:id", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    if (req.user) await assertCanAccessModerationCase(req.user, req.params.id);
    const case_ = await getModerationCase(req.params.id);
    if (!case_) return res.status(404).json({ error: "Case not found" });
    res.json(case_);
  } catch (err) {
    const status = err instanceof AuthorizationError ? (err as AuthorizationError).statusCode : 400;
    res.status(status).json({ error: (err as Error).message });
  }
});

router.get("/moderation/safety-events", requireAuth, async (_req: AuthenticatedRequest, res) => {
  try {
    const limit = _req.query.limit ? parseInt(_req.query.limit as string) : 20;
    const events = await getRecentSafetyEvents(limit);
    res.json(events);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.post("/parent-guidance/generate", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    if (req.body.householdId && req.user) {
      await assertCanAccessHousehold(req.user, req.body.householdId);
    }
    const report = await generateParentGuidance(req.body);
    res.status(201).json(report);
  } catch (err) {
    const status = err instanceof AuthorizationError ? (err as AuthorizationError).statusCode : 400;
    res.status(status).json({ error: (err as Error).message });
  }
});

router.get("/parent-guidance/reports/:householdId", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    if (req.user) await assertCanAccessHousehold(req.user, req.params.householdId);
    const limit = req.query.limit ? parseInt(req.query.limit as string) : 10;
    const reports = await getParentGuidanceReports(req.params.householdId, limit);
    res.json(reports);
  } catch (err) {
    const status = err instanceof AuthorizationError ? (err as AuthorizationError).statusCode : 400;
    res.status(status).json({ error: (err as Error).message });
  }
});

router.get("/parent-guidance/report/:id", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    if (req.user) await assertCanAccessParentGuidanceReport(req.user, req.params.id);
    const report = await getParentGuidanceReport(req.params.id);
    if (!report) return res.status(404).json({ error: "Report not found" });
    res.json(report);
  } catch (err) {
    const status = err instanceof AuthorizationError ? (err as AuthorizationError).statusCode : 400;
    res.status(status).json({ error: (err as Error).message });
  }
});

router.patch("/parent-guidance/report/:id/read", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    if (req.user) await assertCanAccessParentGuidanceReport(req.user, req.params.id);
    const report = await markReportAsRead(req.params.id);
    res.json(report);
  } catch (err) {
    const status = err instanceof AuthorizationError ? (err as AuthorizationError).statusCode : 400;
    res.status(status).json({ error: (err as Error).message });
  }
});

router.patch("/parent-guidance/report/:id/feedback", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    if (req.user) await assertCanAccessParentGuidanceReport(req.user, req.params.id);
    const { feedback } = req.body;
    const report = await recordParentFeedback(req.params.id, feedback);
    res.json(report);
  } catch (err) {
    const status = err instanceof AuthorizationError ? (err as AuthorizationError).statusCode : 400;
    res.status(status).json({ error: (err as Error).message });
  }
});

export default router;
