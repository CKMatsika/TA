import { Router } from "express";
import { checkContentQuality, getQualityCheck, } from "../../services/content-quality-service.js";
import { moderateContent, getModerationCase, getRecentSafetyEvents, } from "../../services/moderation-service.js";
import { generateParentGuidance, getParentGuidanceReports, getParentGuidanceReport, markReportAsRead, recordParentFeedback, } from "../../services/parent-guidance-service.js";
import { requireRole } from "../../middleware/auth-middleware.js";

const router = Router();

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

router.get("/moderation/safety-events", async (req, res) => {
  try {
    const limit = req.query.limit ? parseInt(req.query.limit as string) : 20;
    const events = await getRecentSafetyEvents(limit);
    res.json(events);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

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

export default router;
