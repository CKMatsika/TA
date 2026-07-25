import { Router } from "express";
import * as progressionService from "../services/lesson-progression-service.js";
import { requireAuth, AuthenticatedRequest } from "../middleware/auth-middleware.js";
import prisma from "../services/database.js";

const router = Router();

// ── Lesson Progression ─────────────────────────────────────────────────

router.post("/lessons/:lessonId/start", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const { studentProfileId } = req.body;
    if (!studentProfileId) return res.status(400).json({ error: "studentProfileId is required" });
    const result = await progressionService.startLesson(studentProfileId, req.params.lessonId);
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.post("/lessons/:lessonId/quiz", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const { studentProfileId, quizLevel, score, totalMarks, answers } = req.body;
    if (!studentProfileId || !quizLevel || score === undefined || !totalMarks) {
      return res.status(400).json({ error: "studentProfileId, quizLevel, score, totalMarks required" });
    }
    const result = await progressionService.recordQuizAttempt({ studentProfileId, lessonId: req.params.lessonId, quizLevel, score, totalMarks, answers });
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.get("/students/:studentProfileId/progress", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const result = await progressionService.getStudentProgression(req.params.studentProfileId);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.get("/students/:studentProfileId/subjects/:subjectId/progress", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const result = await progressionService.getSubjectProgress(req.params.studentProfileId, req.params.subjectId);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.post("/lessons/:lessonId/unlock-next", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const { studentProfileId, nextLessonId } = req.body;
    if (!studentProfileId || !nextLessonId) return res.status(400).json({ error: "studentProfileId and nextLessonId required" });
    const result = await progressionService.unlockNextLesson(studentProfileId, req.params.lessonId, nextLessonId);
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

// ── Student Dashboard (home-learning) ──────────────────────────────────

router.get("/students/:studentProfileId/dashboard", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const student = await prisma.studentProfile.findUnique({
      where: { id: req.params.studentProfileId },
      include: {
        enrolledSubjects: { include: { subject: true, syllabus: true } },
        academicProfile: { include: { level: true, curriculum: true, school: true } },
        learnerProfile: true,
        lessonProgress: { orderBy: { updatedAt: "desc" } },
        streaks: { orderBy: { createdAt: "desc" }, take: 1 },
        pointTransactions: { orderBy: { createdAt: "desc" }, take: 10 },
      },
    });
    if (!student) return res.status(404).json({ error: "Student not found" });

    const totalLessons = student.lessonProgress.length;
    const masteredLessons = student.lessonProgress.filter((p) => p.mastered).length;

    res.json({
      id: student.id,
      firstName: student.firstName,
      lastName: student.lastName,
      preferredName: student.preferredName,
      username: student.username,
      academicProfile: student.academicProfile,
      subjects: student.enrolledSubjects.map((e) => ({
        id: e.subject.id,
        name: e.subject.name,
        code: e.subject.code,
        syllabus: e.syllabus?.name ?? null,
      })),
      progress: {
        totalLessons,
        masteredLessons,
        completionPercent: totalLessons > 0 ? Math.round((masteredLessons / totalLessons) * 100) : 0,
      },
      learnerProfile: student.learnerProfile,
      recentPoints: student.pointTransactions,
    });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

// ── Homework Study Assistant ───────────────────────────────────────────

router.post("/homework/sessions", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const { studentProfileId, question, subject, topic, mode, context } = req.body;
    if (!studentProfileId || !question) {
      return res.status(400).json({ error: "studentProfileId and question are required" });
    }
    const validModes = ["EXPLAIN_CONCEPT", "GIVE_HINT", "SHOW_EXAMPLE", "CHECK_ATTEMPT", "GUIDING_QUESTIONS", "REVISE_FIRST"] as const;
    const resolvedMode = validModes.includes(mode) ? mode : "EXPLAIN_CONCEPT";
    const session = await prisma.homeworkSession.create({
      data: {
        studentId: studentProfileId,
        question,
        subject: subject ?? null,
        topic: topic ?? null,
        mode: resolvedMode,
        context: context ?? null,
        status: "active",
      },
    });
    res.status(201).json(session);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.post("/homework/sessions/:sessionId/messages", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const { role, content } = req.body;
    if (!role || !content) return res.status(400).json({ error: "role and content are required" });
    const msg = await prisma.homeworkMessage.create({
      data: { sessionId: req.params.sessionId, role, content },
    });
    res.status(201).json(msg);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.get("/homework/sessions/:sessionId", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const session = await prisma.homeworkSession.findUnique({
      where: { id: req.params.sessionId },
      include: { messages: { orderBy: { createdAt: "asc" } } },
    });
    if (!session) return res.status(404).json({ error: "Session not found" });
    res.json(session);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.get("/homework/sessions", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const { studentProfileId } = req.query;
    const where: any = {};
    if (studentProfileId) where.studentId = studentProfileId;
    const sessions = await prisma.homeworkSession.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: 20,
    });
    res.json(sessions);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

// ── Student Notebook (private) ─────────────────────────────────────────

router.post("/notebooks", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const { studentProfileId, title, subjectId, topicId } = req.body;
    if (!studentProfileId || !title) return res.status(400).json({ error: "studentProfileId and title required" });
    const notebook = await prisma.studentNotebook.create({
      data: { studentId: studentProfileId, title, subjectId: subjectId ?? null, topicId: topicId ?? null },
    });
    res.status(201).json(notebook);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.get("/notebooks", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const { studentProfileId } = req.query;
    const where: any = {};
    if (studentProfileId) where.studentId = studentProfileId;
    const notebooks = await prisma.studentNotebook.findMany({
      where,
      orderBy: { updatedAt: "desc" },
    });
    res.json(notebooks);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.post("/notebooks/:notebookId/uploads", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const { studentProfileId, fileName, mimeType, filePath, fileSize } = req.body;
    if (!studentProfileId || !fileName || !mimeType || !filePath) {
      return res.status(400).json({ error: "studentProfileId, fileName, mimeType, and filePath required" });
    }
    const upload = await prisma.studentPrivateUpload.create({
      data: {
        notebookId: req.params.notebookId,
        studentId: studentProfileId,
        fileName,
        mimeType,
        filePath,
        fileSize: fileSize ?? null,
      },
    });
    res.status(201).json(upload);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

export default router;
