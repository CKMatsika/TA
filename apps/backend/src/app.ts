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
import parentRouter from "./routes/parent.js";
import homeCurriculumRouter from "./routes/home-curriculum.js";
import learningRouter from "./routes/learning.js";
import parentDashboardRouter from "./routes/parent-dashboard.js";
import gamificationRouter from "./routes/gamification.js";
import studentChatRouter from "./routes/student-chat.js";
import studentResourcesRouter from "./routes/student-resources.js";
import masteryRouter from "./routes/mastery.js";
import competitionsRouter from "./routes/competitions.js";
import notificationsRouter from "./routes/notifications.js";
import { requireAuth } from "./middleware/auth-middleware.js";
import aiLearningRouter from "./routes/ai/learning.js";
import aiWritingRouter from "./routes/ai/writing.js";
import aiSafetyRouter from "./routes/ai/safety.js";
import aiAssistRouter from "./routes/ai/assist.js";
import aiServicesModularRouter from "./routes/ai/services.js";
import aiConfigRouter from "./routes/ai/config.js";
import aiAdminRouter from "./routes/ai/admin/admin.js";

const app = express();

app.use(cors());
app.use(express.json({ limit: "50mb" }));

// Global auth — all /api/v1/* routes require a valid JWT except public endpoints
const PUBLIC_API_PATHS = ["/auth", "/parent/register", "/parent/verify-email"];
app.use("/api/v1", (req, res, next) => {
  if (PUBLIC_API_PATHS.some(p => req.path.startsWith(p))) return next();
  requireAuth(req, res, next);
});

app.use("/api/v1/auth", authRouter);
app.use("/api/v1/classes", classesRouter);
app.use("/api/v1/notebooks", notebooksRouter);
app.use("/api/v1/lessons", lessonsRouter);
app.use("/api/v1/lessons/:lessonId/study-aids", studyAidsRouter);
app.use("/api/v1/ai", aiRouter);
app.use("/api/v1/curriculum", curriculumRouter);
app.use("/api/v1/source-library", sourceLibraryRouter);
app.use("/api/v1/uploads", uploadsRouter);
app.use("/api/v1/notebooks/:notebookId/chat", notebookChatRouter);
app.use("/api/v1/vector-search", vectorSearchRouter);
app.use("/api/v1/generated-resources", generatedResourcesRouter);
app.use("/api/v1/studio", studioRouter);
app.use("/api/v1/flashcards", flashcardsRouter);
app.use("/api/v1/quizzes", quizzesRouter);
app.use("/api/v1/mindmaps", mindmapsRouter);
app.use("/api/v1/media", audioVideoRouter);
app.use("/api/v1/generation-jobs", generationJobsRouter);
app.use("/api/v1/prompt-templates", promptTemplatesRouter);
app.use("/api/v1/review-queue", reviewQueueRouter);
app.use("/api/v1/progress", studentProgressRouter);
app.use("/api/v1/parent", parentRouter);
app.use("/api/v1/home-curriculum", homeCurriculumRouter);
app.use("/api/v1/learning", learningRouter);
app.use("/api/v1/parent-dashboard", parentDashboardRouter);
app.use("/api/v1/gamification", gamificationRouter);
app.use("/api/v1/student-chat", studentChatRouter);
app.use("/api/v1/student-resources", studentResourcesRouter);
app.use("/api/v1/mastery", masteryRouter);
app.use("/api/v1/competitions", competitionsRouter);
app.use("/api/v1/notifications", notificationsRouter);
// Modular AI routes — replaces monolithic ai-tutor.ts and ai-services.ts
app.use("/api/v1/ai/learning", aiLearningRouter);
app.use("/api/v1/ai/writing", aiWritingRouter);
app.use("/api/v1/ai/safety", aiSafetyRouter);
app.use("/api/v1/ai/assist", aiAssistRouter);
app.use("/api/v1/ai/services", aiServicesModularRouter);
app.use("/api/v1/ai/config", aiConfigRouter);
app.use("/api/v1/ai/admin", aiAdminRouter);

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

export default app;
