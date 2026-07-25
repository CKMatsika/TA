import { Router } from "express";
import * as competitionService from "../services/competition-service.js";
import { requireAuth, AuthenticatedRequest } from "../middleware/auth-middleware.js";

const router = Router();

router.post("/competitions", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const { name, description, scope, startDate, endDate, curriculumId, levelId, subjectId, provinceId, districtId, schoolId, eligibility, rankingMethod, terms } = req.body;
    if (!name || !scope || !startDate || !endDate) return res.status(400).json({ error: "name, scope, startDate, endDate required" });
    const comp = await competitionService.createCompetition({ name, description, scope, startDate, endDate, curriculumId, levelId, subjectId, provinceId, districtId, schoolId, eligibility, rankingMethod, terms });
    res.status(201).json(comp);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.get("/competitions", async (req, res) => {
  try {
    const { scope, subjectId, levelId, status } = req.query;
    const competitions = await competitionService.listCompetitions({
      scope: scope as string, subjectId: subjectId as string,
      levelId: levelId as string, status: status as string,
    });
    res.json(competitions);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.get("/competitions/:id", async (req, res) => {
  try {
    const comp = await competitionService.getCompetition(req.params.id);
    res.json(comp);
  } catch (err) {
    res.status(404).json({ error: (err as Error).message });
  }
});

router.post("/competitions/:id/enter", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const { studentProfileId } = req.body;
    if (!studentProfileId) return res.status(400).json({ error: "studentProfileId required" });
    const entry = await competitionService.enterCompetition(req.params.id, studentProfileId);
    res.json(entry);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.post("/competitions/:id/submit", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const { studentProfileId, score, attemptData } = req.body;
    if (!studentProfileId || score === undefined) return res.status(400).json({ error: "studentProfileId and score required" });
    const entry = await competitionService.submitEntry({ competitionId: req.params.id, studentProfileId, score, attemptData });
    res.json(entry);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.post("/competitions/:competitionId/awards", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const { name, description, position, certificateUrl } = req.body;
    if (!name) return res.status(400).json({ error: "name required" });
    const award = await competitionService.createAward({ competitionId: req.params.competitionId, name, description, position, certificateUrl });
    res.status(201).json(award);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.post("/awards/:awardId/assign", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const { studentProfileId } = req.body;
    if (!studentProfileId) return res.status(400).json({ error: "studentProfileId required" });
    const recipient = await competitionService.assignAward(req.params.awardId, studentProfileId);
    res.json(recipient);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.get("/awards/:studentProfileId", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const awards = await competitionService.getStudentAwards(req.params.studentProfileId);
    res.json(awards);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

export default router;
