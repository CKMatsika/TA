import { Router } from "express";
import { v4 as uuid } from "uuid";
import type { LessonPlan } from "@teacher-assistant/shared";

const router = Router();

// In-memory demo store — replace with a real database.
// Exported so the study-aids route can read a lesson's content to ground
// the AI generation in what the teacher actually taught.
export const lessons: LessonPlan[] = [];

router.get("/", (req, res) => {
  const { classId } = req.query;
  const result = classId
    ? lessons.filter((l) => l.classId === classId)
    : lessons;
  res.json(result);
});

router.post("/", (req, res) => {
  const { classId, title, term, week, objectives, activities, resources, notebookId } =
    req.body ?? {};
  if (!classId || !title || !term || week === undefined) {
    return res
      .status(400)
      .json({ error: "classId, title, term, week are required" });
  }
  const lesson: LessonPlan = {
    id: uuid(),
    classId,
    notebookId,
    title,
    term,
    week,
    objectives: objectives ?? [],
    activities: activities ?? [],
    resources: resources ?? [],
  };
  lessons.push(lesson);
  res.status(201).json(lesson);
});

export default router;
