import "dotenv/config";
import express from "express";
import cors from "cors";
import authRouter from "./routes/auth.js";
import classesRouter from "./routes/classes.js";
import notebooksRouter from "./routes/notebooks.js";
import lessonsRouter from "./routes/lessons.js";
import studyAidsRouter from "./routes/study-aids.js";
import aiRouter from "./routes/ai.js";
import curriculumRouter from "./routes/curriculum.js";
import sourceLibraryRouter from "./routes/source-library.js";
import uploadsRouter from "./routes/uploads.js";
import notebookChatRouter from "./routes/notebook-chat.js";
import vectorSearchRouter from "./routes/vector-search.js";
import generatedResourcesRouter from "./routes/generated-resources.js";
import studioRouter from "./routes/studio.js";
import flashcardsRouter from "./routes/flashcards.js";
import quizzesRouter from "./routes/quizzes.js";
import mindmapsRouter from "./routes/mindmaps.js";
import audioVideoRouter from "./routes/audio-video.js";
import generationJobsRouter from "./routes/generation-jobs.js";
import promptTemplatesRouter from "./routes/prompt-templates.js";
import reviewQueueRouter from "./routes/review-queue.js";
import studentProgressRouter from "./routes/student-progress.js";
import { initSocket } from "./services/websocket.js";
import prisma from "./services/database.js";

const app = express();
const PORT = process.env.PORT ?? 4000;

app.use(cors());
app.use(express.json({ limit: "50mb" }));

// ── Auth (public) ──────────────────────────────────────────────────────
app.use("/api/v1/auth", authRouter);

// ── Phase 1-2 (existing) ────────────────────────────────────────────────
app.use("/api/v1/classes", classesRouter);
app.use("/api/v1/notebooks", notebooksRouter);
app.use("/api/v1/lessons", lessonsRouter);
app.use("/api/v1/lessons/:lessonId/study-aids", studyAidsRouter);
app.use("/api/v1/ai", aiRouter);

// ── Phase 3 (existing) ──────────────────────────────────────────────────
app.use("/api/v1/curriculum", curriculumRouter);
app.use("/api/v1/source-library", sourceLibraryRouter);
app.use("/api/v1/uploads", uploadsRouter);
app.use("/api/v1/notebooks/:notebookId/chat", notebookChatRouter);
app.use("/api/v1/vector-search", vectorSearchRouter);

// ── Phase 4 (new) ───────────────────────────────────────────────────────
app.use("/api/v1/generated-resources", generatedResourcesRouter);
app.use("/api/v1/studio", studioRouter);
app.use("/api/v1/flashcards", flashcardsRouter);
app.use("/api/v1/quizzes", quizzesRouter);
app.use("/api/v1/mindmaps", mindmapsRouter);
app.use("/api/v1/media", audioVideoRouter);
app.use("/api/v1/generation-jobs", generationJobsRouter);
app.use("/api/v1/prompt-templates", promptTemplatesRouter);
app.use("/api/v1/review-queue", reviewQueueRouter);

// ── Phase 5 (student progress) ─────────────────────────────────────────
app.use("/api/v1/progress", studentProgressRouter);

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

const server = app.listen(PORT, () => {
  console.log(`Teacher Assistant API listening on http://localhost:${PORT}`);
});

initSocket(server);

process.on("SIGTERM", async () => {
  await prisma.$disconnect();
  server.close();
});

process.on("SIGINT", async () => {
  await prisma.$disconnect();
  server.close();
});

export default app;
