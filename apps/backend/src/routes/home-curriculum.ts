import { Router } from "express";
import prisma from "../services/database.js";

const router = Router();

// ── Curriculum Authorities (ZIMSEC, Cambridge, etc.) ───────────────────

router.get("/authorities", async (_req, res) => {
  try {
    const authorities = await prisma.curriculumAuthority.findMany({
      orderBy: { name: "asc" },
    });
    res.json(authorities);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.get("/authorities/:id", async (req, res) => {
  try {
    const authority = await prisma.curriculumAuthority.findUnique({
      where: { id: req.params.id },
      include: { curricula: { orderBy: { name: "asc" } } },
    });
    if (!authority) return res.status(404).json({ error: "Authority not found" });
    res.json(authority);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

// ── Curriculum Frameworks ──────────────────────────────────────────────

router.get("/frameworks", async (req, res) => {
  try {
    const where: any = {};
    if (req.query.authorityId) where.authorityId = req.query.authorityId;
    const frameworks = await prisma.curriculumFramework.findMany({
      where,
      orderBy: { name: "asc" },
    });
    res.json(frameworks);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.get("/frameworks/:id", async (req, res) => {
  try {
    const framework = await prisma.curriculumFramework.findUnique({
      where: { id: req.params.id },
      include: {
        programmes: { orderBy: { name: "asc" } },
        levels: { orderBy: { sortOrder: "asc" } },
      },
    });
    if (!framework) return res.status(404).json({ error: "Framework not found" });
    res.json(framework);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

// ── Curriculum Programmes ──────────────────────────────────────────────

router.get("/frameworks/:id/programmes", async (req, res) => {
  try {
    const programmes = await prisma.curriculumProgramme.findMany({
      where: { curriculumId: req.params.id },
      orderBy: { name: "asc" },
    });
    res.json(programmes);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.get("/programmes/:id", async (req, res) => {
  try {
    const programme = await prisma.curriculumProgramme.findUnique({
      where: { id: req.params.id },
      include: { levels: { orderBy: { sortOrder: "asc" } } },
    });
    if (!programme) return res.status(404).json({ error: "Programme not found" });
    res.json(programme);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

// ── Curriculum Levels ──────────────────────────────────────────────────

router.get("/frameworks/:id/levels", async (req, res) => {
  try {
    const levels = await prisma.curriculumLevel.findMany({
      where: { curriculumId: req.params.id },
      orderBy: { sortOrder: "asc" },
    });
    res.json(levels);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.get("/programmes/:id/levels", async (req, res) => {
  try {
    const levels = await prisma.curriculumLevel.findMany({
      where: { programmeId: req.params.id },
      orderBy: { sortOrder: "asc" },
    });
    res.json(levels);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.get("/levels/:id", async (req, res) => {
  try {
    const level = await prisma.curriculumLevel.findUnique({
      where: { id: req.params.id },
      include: {
        subjects: { orderBy: { sortOrder: "asc" } },
        syllabuses: true,
      },
    });
    if (!level) return res.status(404).json({ error: "Level not found" });
    res.json(level);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

// ── Subject Offerings ──────────────────────────────────────────────────

router.get("/levels/:id/subjects", async (req, res) => {
  try {
    const subjects = await prisma.subjectOffering.findMany({
      where: { levelId: req.params.id },
      include: { syllabuses: true },
      orderBy: { sortOrder: "asc" },
    });
    res.json(subjects);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.get("/subjects/:id", async (req, res) => {
  try {
    const subject = await prisma.subjectOffering.findUnique({
      where: { id: req.params.id },
      include: { syllabuses: true },
    });
    if (!subject) return res.status(404).json({ error: "Subject not found" });
    res.json(subject);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

// ── Syllabuses ─────────────────────────────────────────────────────────

router.get("/subjects/:id/syllabuses", async (req, res) => {
  try {
    const syllabuses = await prisma.syllabus.findMany({
      where: { subjectId: req.params.id },
      include: { versions: { where: { isActive: true } } },
      orderBy: { name: "asc" },
    });
    res.json(syllabuses);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.get("/syllabuses/:id", async (req, res) => {
  try {
    const syllabus = await prisma.syllabus.findUnique({
      where: { id: req.params.id },
      include: { versions: { orderBy: { version: "desc" } } },
    });
    if (!syllabus) return res.status(404).json({ error: "Syllabus not found" });
    res.json(syllabus);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

export default router;
