import { Router } from "express";
import { v4 as uuid } from "uuid";
import type { SchoolClass } from "@teacher-assistant/shared";

const router = Router();

// In-memory demo store — replace with a real database (Postgres, SQLite, etc).
const classes: SchoolClass[] = [
  {
    id: "class-1",
    name: "Form 3B",
    subject: "Mathematics",
    teacherId: "teacher-1",
    studentIds: [],
  },
];

router.get("/", (_req, res) => {
  res.json(classes);
});

router.post("/", (req, res) => {
  const { name, subject, teacherId } = req.body ?? {};
  if (!name || !subject || !teacherId) {
    return res.status(400).json({ error: "name, subject, teacherId are required" });
  }
  const newClass: SchoolClass = {
    id: uuid(),
    name,
    subject,
    teacherId,
    studentIds: [],
  };
  classes.push(newClass);
  res.status(201).json(newClass);
});

export default router;
