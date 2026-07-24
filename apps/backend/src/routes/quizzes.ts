import { Router } from "express";
import * as quizzes from "../services/quiz-repository.js";

const router = Router();

router.get("/", async (req, res) => {
  try {
    const { notebookId, lessonId, creatorId, subjectId, page, pageSize } = req.query;
    const result = await quizzes.listQuizzes({
      notebookId: notebookId as string,
      lessonId: lessonId as string,
      creatorId: creatorId as string,
      subjectId: subjectId as string,
      page: page ? parseInt(page as string) : 1,
      pageSize: pageSize ? parseInt(pageSize as string) : 20,
    });
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.post("/", async (req, res) => {
  try {
    const quiz = await quizzes.createQuiz(req.body);
    res.status(201).json(quiz);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const quiz = await quizzes.getQuiz(req.params.id);
    if (!quiz) return res.status(404).json({ error: "Quiz not found" });
    res.json(quiz);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.post("/:quizId/questions", async (req, res) => {
  try {
    const question = await quizzes.addQuestion({ quizId: req.params.quizId, ...req.body });
    res.status(201).json(question);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.post("/:quizId/questions/bulk", async (req, res) => {
  try {
    const questions = await quizzes.bulkAddQuestions(req.params.quizId, req.body.questions);
    res.status(201).json(questions);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.delete("/questions/:id", async (req, res) => {
  try {
    await quizzes.deleteQuestion(req.params.id);
    res.json({ deleted: true });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.post("/:quizId/attempts", async (req, res) => {
  try {
    const { studentId } = req.body;
    if (!studentId) return res.status(400).json({ error: "studentId required" });
    const attempt = await quizzes.startAttempt({ quizId: req.params.quizId, studentId });
    res.status(201).json(attempt);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.post("/attempts/:id/submit", async (req, res) => {
  try {
    const { answers } = req.body;
    if (!answers) return res.status(400).json({ error: "answers required" });
    const attempt = await quizzes.submitAttempt(req.params.id, answers);
    res.json(attempt);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.get("/attempts/:id", async (req, res) => {
  try {
    const attempt = await quizzes.getAttempt(req.params.id);
    if (!attempt) return res.status(404).json({ error: "Attempt not found" });
    res.json(attempt);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.get("/:quizId/attempts", async (req, res) => {
  try {
    const { page, pageSize } = req.query;
    const result = await quizzes.listAttempts(
      req.params.quizId,
      page ? parseInt(page as string) : 1,
      pageSize ? parseInt(pageSize as string) : 20
    );
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

export default router;
