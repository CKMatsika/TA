import { Router } from "express";
import * as repo from "../services/curriculum-repository.js";

const router = Router();

// ── Curriculum ─────────────────────────────────────────────────────────

router.get("/", async (_req, res) => {
  try {
    const curricula = await repo.listCurricula();
    res.json(curricula);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.post("/", async (req, res) => {
  try {
    const { name, code, description, educationLevelId } = req.body;
    if (!name || !code || !educationLevelId) {
      return res.status(400).json({ error: "name, code, educationLevelId required" });
    }
    const curriculum = await repo.createCurriculum({ name, code, description, educationLevelId });
    res.status(201).json(curriculum);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.get("/tree", async (req, res) => {
  try {
    const { educationLevelId } = req.query;
    const tree = await repo.getFullCurriculumTree(educationLevelId as string | undefined);
    res.json(tree);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const curriculum = await repo.getCurriculum(req.params.id);
    if (!curriculum) return res.status(404).json({ error: "Curriculum not found" });
    res.json(curriculum);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.put("/:id", async (req, res) => {
  try {
    const curriculum = await repo.updateCurriculum(req.params.id, req.body);
    res.json(curriculum);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    await repo.deleteCurriculum(req.params.id);
    res.status(204).send();
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

// ── Curriculum Versions ────────────────────────────────────────────────

router.get("/:curriculumId/versions", async (req, res) => {
  try {
    const versions = await repo.listCurriculumVersions(req.params.curriculumId);
    res.json(versions);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.post("/:curriculumId/versions", async (req, res) => {
  try {
    const { version, label, description, isActive } = req.body;
    if (!version || !label) {
      return res.status(400).json({ error: "version and label required" });
    }
    const cv = await repo.createCurriculumVersion({
      curriculumId: req.params.curriculumId,
      version,
      label,
      description,
      isActive,
    });
    res.status(201).json(cv);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

// ── Education Levels ───────────────────────────────────────────────────

router.get("/education-levels", async (_req, res) => {
  try {
    const levels = await repo.listEducationLevels();
    res.json(levels);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.post("/education-levels", async (req, res) => {
  try {
    const { name, description } = req.body;
    if (!name) return res.status(400).json({ error: "name required" });
    const level = await repo.createEducationLevel({ name, description });
    res.status(201).json(level);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

// ── Grade Levels ───────────────────────────────────────────────────────

router.get("/grade-levels", async (req, res) => {
  try {
    const { educationLevelId } = req.query;
    if (!educationLevelId) return res.status(400).json({ error: "educationLevelId required" });
    const grades = await repo.listGradeLevels(educationLevelId as string);
    res.json(grades);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.post("/grade-levels", async (req, res) => {
  try {
    const { name, level, educationLevelId } = req.body;
    if (!name || level === undefined || !educationLevelId) {
      return res.status(400).json({ error: "name, level, educationLevelId required" });
    }
    const grade = await repo.createGradeLevel({ name, level, educationLevelId });
    res.status(201).json(grade);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

// ── Subjects ───────────────────────────────────────────────────────────

router.get("/subjects", async (req, res) => {
  try {
    const { gradeLevelId, curriculumId } = req.query;
    const subjects = await repo.listSubjects(gradeLevelId as string | undefined, curriculumId as string | undefined);
    res.json(subjects);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.post("/subjects", async (req, res) => {
  try {
    const { name, code, gradeLevelId, curriculumId } = req.body;
    if (!name || !code || !gradeLevelId) {
      return res.status(400).json({ error: "name, code, gradeLevelId required" });
    }
    const subject = await repo.createSubject({ name, code, gradeLevelId, curriculumId });
    res.status(201).json(subject);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

// ── Units ──────────────────────────────────────────────────────────────

router.get("/subjects/:subjectId/units", async (req, res) => {
  try {
    const units = await repo.listUnits(req.params.subjectId);
    res.json(units);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.post("/subjects/:subjectId/units", async (req, res) => {
  try {
    const { title, description, order } = req.body;
    if (!title) return res.status(400).json({ error: "title required" });
    const unit = await repo.createUnit({ title, description, subjectId: req.params.subjectId, order });
    res.status(201).json(unit);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

// ── Topics ─────────────────────────────────────────────────────────────

router.get("/units/:unitId/topics", async (req, res) => {
  try {
    const topics = await repo.listTopics(req.params.unitId);
    res.json(topics);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.post("/units/:unitId/topics", async (req, res) => {
  try {
    const { title, description } = req.body;
    if (!title) return res.status(400).json({ error: "title required" });
    const topic = await repo.createTopic({ title, description, unitId: req.params.unitId });
    res.status(201).json(topic);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

// ── Sub Topics ─────────────────────────────────────────────────────────

router.get("/topics/:topicId/sub-topics", async (req, res) => {
  try {
    const subTopics = await repo.listSubTopics(req.params.topicId);
    res.json(subTopics);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.post("/topics/:topicId/sub-topics", async (req, res) => {
  try {
    const { title, description } = req.body;
    if (!title) return res.status(400).json({ error: "title required" });
    const subTopic = await repo.createSubTopic({ title, description, topicId: req.params.topicId });
    res.status(201).json(subTopic);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

// ── Learning Objectives & Competencies ─────────────────────────────────

router.post("/learning-objectives", async (req, res) => {
  try {
    const { description, subTopicId, lessonId, competencyId } = req.body;
    if (!description) return res.status(400).json({ error: "description required" });
    const obj = await repo.createLearningObjective({ description, subTopicId, lessonId, competencyId });
    res.status(201).json(obj);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.get("/competencies", async (_req, res) => {
  try {
    const competencies = await repo.listCompetencies();
    res.json(competencies);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.post("/competencies", async (req, res) => {
  try {
    const { code, name, description } = req.body;
    if (!code || !name) return res.status(400).json({ error: "code and name required" });
    const competency = await repo.createCompetency({ code, name, description });
    res.status(201).json(competency);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

export default router;