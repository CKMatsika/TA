import { Router } from "express";
import * as masteryService from "../services/mastery-service.js";
import { requireAuth, AuthenticatedRequest } from "../middleware/auth-middleware.js";

const router = Router();

router.get("/:studentProfileId", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const data = await masteryService.getStudentMastery(req.params.studentProfileId);
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.post("/subjects", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const { studentProfileId, subjectId, score, completed, mastered } = req.body;
    if (!studentProfileId || !subjectId) return res.status(400).json({ error: "studentProfileId and subjectId required" });
    const result = await masteryService.updateSubjectMastery({ studentProfileId, subjectId, score: score ?? 0, completed: completed ?? false, mastered: mastered ?? false });
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.post("/topics", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const { studentProfileId, topicId, score, completed, mastered } = req.body;
    if (!studentProfileId || !topicId) return res.status(400).json({ error: "studentProfileId and topicId required" });
    const result = await masteryService.updateTopicMastery({ studentProfileId, topicId, score: score ?? 0, completed: completed ?? false, mastered: mastered ?? false });
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.post("/objectives", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const { studentProfileId, objectiveId, correct } = req.body;
    if (!studentProfileId || !objectiveId) return res.status(400).json({ error: "studentProfileId and objectiveId required" });
    const result = await masteryService.updateObjectiveMastery({ studentProfileId, objectiveId, correct: correct ?? false });
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.post("/competencies", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const { studentProfileId, competencyId, masteryLevel } = req.body;
    if (!studentProfileId || !competencyId || masteryLevel === undefined) {
      return res.status(400).json({ error: "studentProfileId, competencyId, masteryLevel required" });
    }
    const result = await masteryService.updateCompetencyMastery({ studentProfileId, competencyId, masteryLevel });
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.post("/remediation", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const { studentProfileId, lessonId, quizLevel, weakConcepts, weakObjectives, recommendedSections, recommendedFlashcards, practiceActivities } = req.body;
    if (!studentProfileId || !lessonId) return res.status(400).json({ error: "studentProfileId and lessonId required" });
    const plan = await masteryService.createRemediationPlan({
      studentProfileId, lessonId, quizLevel: quizLevel ?? "BEGINNER",
      weakConcepts: weakConcepts ?? [], weakObjectives: weakObjectives ?? [],
      recommendedSections: recommendedSections ?? [], recommendedFlashcards: recommendedFlashcards ?? [],
      practiceActivities: practiceActivities ?? [],
    });
    res.status(201).json(plan);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.get("/remediation/:studentProfileId", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const plans = await masteryService.getRemediationPlans(req.params.studentProfileId);
    res.json(plans);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.post("/insights", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const { studentProfileId, insightType, description, evidence, priority } = req.body;
    if (!studentProfileId || !insightType || !description) return res.status(400).json({ error: "studentProfileId, insightType, description required" });
    const insight = await masteryService.createInsight({ studentProfileId, insightType, description, evidence, priority });
    res.status(201).json(insight);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.get("/insights/:studentProfileId", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const insights = await masteryService.getInsights(req.params.studentProfileId);
    res.json(insights);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.post("/recommendations", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const { studentProfileId, subjectId, topicId, lessonId, recommendationType, explanation, evidence, priority } = req.body;
    if (!studentProfileId || !recommendationType || !explanation) {
      return res.status(400).json({ error: "studentProfileId, recommendationType, explanation required" });
    }
    const rec = await masteryService.createRecommendation({ studentProfileId, subjectId, topicId, lessonId, recommendationType, explanation, evidence, priority });
    res.status(201).json(rec);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.get("/recommendations/:studentProfileId", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const { parentVisible } = req.query;
    const recs = await masteryService.getRecommendations(
      req.params.studentProfileId,
      parentVisible !== undefined ? parentVisible === "true" : undefined
    );
    res.json(recs);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

export default router;
