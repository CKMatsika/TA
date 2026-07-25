import { Router } from "express";
import * as gamificationService from "../services/gamification-service.js";
import { requireAuth, AuthenticatedRequest } from "../middleware/auth-middleware.js";
import prisma from "../services/database.js";

const router = Router();

router.get("/points/:studentProfileId", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const total = await gamificationService.getTotalPoints(req.params.studentProfileId);
    const history = await gamificationService.getPointHistory(req.params.studentProfileId);
    res.json({ total, history });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.post("/points/award", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const { studentProfileId, source, points, description, sourceId } = req.body;
    if (!studentProfileId || !source || points === undefined) {
      return res.status(400).json({ error: "studentProfileId, source, and points are required" });
    }
    const result = await gamificationService.awardPoints({ studentProfileId, source, points, description, sourceId });
    res.status(201).json(result);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.get("/streak/:studentProfileId", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const streak = await prisma.streak.findFirst({
      where: { studentId: req.params.studentProfileId },
      orderBy: { createdAt: "desc" },
    });
    res.json(streak ?? { count: 0, streakType: "DAILY_STUDY" });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.get("/achievements/:studentProfileId", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const achievements = await gamificationService.getAchievements(req.params.studentProfileId);
    res.json(achievements);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.get("/leaderboard", async (req, res) => {
  try {
    const { scope, curriculumId, levelId, subjectId, period, limit } = req.query;
    const result = await gamificationService.getLeaderboard({
      scope: scope as string,
      curriculumId: curriculumId as string,
      levelId: levelId as string,
      subjectId: subjectId as string,
      period: period as string,
      limit: limit ? parseInt(limit as string) : undefined,
    });
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

export default router;
