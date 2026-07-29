import { Router } from "express";
import * as dashboardService from "../services/parent-dashboard-service.js";
import { requireAuth, AuthenticatedRequest } from "../middleware/auth-middleware.js";
import { assertCanAccessStudent, AuthorizationError } from "../services/authorization.js";
import prisma from "../services/database.js";

const router = Router();

router.get("/dashboard", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const profile = await prisma.parentGuardianProfile.findUnique({ where: { userId: req.user!.sub } });
    if (!profile) return res.status(404).json({ error: "Parent profile not found" });
    const dashboard = await dashboardService.getDashboard(profile.id);
    res.json(dashboard);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.get("/children/:studentProfileId", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    if (req.user) await assertCanAccessStudent(req.user, req.params.studentProfileId);
    const detail = await dashboardService.getChildDetail(req.params.studentProfileId);
    res.json(detail);
  } catch (err) {
    const status = err instanceof AuthorizationError ? (err as AuthorizationError).statusCode : 404;
    res.status(status).json({ error: (err as Error).message });
  }
});

router.get("/children/:studentProfileId/guidance", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    if (req.user) await assertCanAccessStudent(req.user, req.params.studentProfileId);
    const guidance = await dashboardService.getParentGuidance(req.params.studentProfileId);
    res.json(guidance);
  } catch (err) {
    const status = err instanceof AuthorizationError ? (err as AuthorizationError).statusCode : 500;
    res.status(status).json({ error: (err as Error).message });
  }
});

router.post("/children/:studentProfileId/guidance", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    if (req.user) await assertCanAccessStudent(req.user, req.params.studentProfileId);
    const { guidanceText, summaryText, focusArea, homeActivity, questionPrompts } = req.body;
    if (!guidanceText) return res.status(400).json({ error: "guidanceText is required" });
    const result = await dashboardService.createGuidance({
      studentProfileId: req.params.studentProfileId,
      guidanceText,
      summaryText,
      focusArea,
      homeActivity,
      questionPrompts,
    });
    res.status(201).json(result);
  } catch (err) {
    const status = err instanceof AuthorizationError ? (err as AuthorizationError).statusCode : 500;
    res.status(status).json({ error: (err as Error).message });
  }
});

export default router;
