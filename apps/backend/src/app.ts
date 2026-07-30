import "dotenv/config";
import express from "express";
import cors from "cors";
import { securityHeaders } from "./middleware/security.js";
import { httpLogger, requestIdMiddleware, performanceTiming } from "./services/observability.js";
import { dynamicRateLimiter, authLimiter, uploadLimiter, strictAiLimiter } from "./middleware/rate-limit.js";
import { requireAuth } from "./middleware/auth-middleware.js";
import { AuthorizationError } from "./services/authorization.js";
import { trackError } from "./services/error-tracker.js";
import { getHealth, getReadiness, getLiveness } from "./services/health.js";

import { apiDocsRouter } from "./services/api-docs.js";
import contentStudioRouter from "./routes/content-studio.js";
import adaptiveLearningRouter from "./routes/adaptive-learning.js";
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
import aiLearningRouter from "./routes/ai/learning.js";
import aiWritingRouter from "./routes/ai/writing.js";
import aiSafetyRouter from "./routes/ai/safety.js";
import aiAssistRouter from "./routes/ai/assist.js";
import aiServicesModularRouter from "./routes/ai/services.js";
import aiConfigRouter from "./routes/ai/config.js";
import aiAdminRouter from "./routes/ai/admin/admin.js";
import learningIntelligenceRouter from "./routes/learning-intelligence.js";
import enterpriseRouter from "./routes/enterprise.js";
import translationRouter from "./routes/translation.js";
import sponsoredAccessRouter from "./routes/sponsored-access.js";
import partnerApiRouter from "./routes/partner-api.js";
import curriculumMappingRouter from "./routes/curriculum-mapping.js";
import dataOperationsRouter from "./routes/data-operations.js";
import policyRouter from "./routes/policy.js";
import voucherRedemptionRouter from "./routes/voucher-redemption.js";
import { requireTenant } from "./middleware/tenant.js";

const app = express();

// ── Observability (first — before all middleware) ──────────────────────
app.use(requestIdMiddleware);
app.use(httpLogger);
app.use(performanceTiming);

// ── Security headers ──────────────────────────────────────────────────
app.use(securityHeaders);

// ── Body parsing ──────────────────────────────────────────────────────
app.use(cors());
app.use(express.json({ limit: "50mb" }));

// Global auth — all /api/v1/* routes require a valid JWT except public endpoints
const PUBLIC_API_PATHS = ["/auth", "/parent/register", "/parent/verify-email"];
app.use("/api/v1", (req, res, next) => {
  if (PUBLIC_API_PATHS.some(p => req.path.startsWith(p))) return next();
  requireAuth(req, res, next);
});

// ── Rate limiting (after auth, skipped in test environment) ──
if (process.env.NODE_ENV !== "test") {
  app.use("/api/v1/auth/login", authLimiter);
  app.use("/api/v1/auth/register", authLimiter);
  app.use("/api/v1/ai", strictAiLimiter);
  app.use("/api/v1/ai/learning", strictAiLimiter);
  app.use("/api/v1/ai/writing", strictAiLimiter);
  app.use("/api/v1/ai/assist", strictAiLimiter);
  app.use("/api/v1/ai/safety", strictAiLimiter);
  app.use("/api/v1/ai/services", strictAiLimiter);
  app.use("/api/v1/ai/admin", strictAiLimiter);
  app.use("/api/v1/uploads", uploadLimiter);
}

// ── Route mounts ──────────────────────────────────────────────────────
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
app.use("/api/v1/ai/learning", aiLearningRouter);
app.use("/api/v1/ai/writing", aiWritingRouter);
app.use("/api/v1/ai/safety", aiSafetyRouter);
app.use("/api/v1/ai/assist", aiAssistRouter);
app.use("/api/v1/ai/services", aiServicesModularRouter);
app.use("/api/v1/ai/config", aiConfigRouter);
app.use("/api/v1/ai/admin", aiAdminRouter);

// ── Content Studio ────────────────────────────────────────────────────
app.use("/api/v1/content-studio", contentStudioRouter);

// ── Adaptive Learning ─────────────────────────────────────────────────
app.use("/api/v1/adaptive-learning", adaptiveLearningRouter);

// ── Learning Intelligence ────────────────────────────────────────────
app.use("/api/v1/learning-intelligence", learningIntelligenceRouter);

// ── Phase 12: Enterprise / Multi-Tenant ─────────────────────────────
app.use("/api/v1/enterprise", enterpriseRouter);

// ── Phase 12: Translation Workflow ──────────────────────────────────
app.use("/api/v1/translations", translationRouter);

// ── Phase 12: Partner API (tenant-scoped) ───────────────────────────
app.use("/api/v1/partner-api", requireTenant, partnerApiRouter);

// ── Phase 12: Sponsored Access & Vouchers ───────────────────────────
app.use("/api/v1/sponsored-access", requireTenant, sponsoredAccessRouter);

// ── Phase 12: Curriculum Mapping ────────────────────────────────────
app.use("/api/v1/curriculum-mapping", curriculumMappingRouter);

// ── Phase 12: Data Export/Import ────────────────────────────────────
app.use("/api/v1/data-operations", requireTenant, dataOperationsRouter);

// ── Phase 12: Policy & Consent ─────────────────────────────────────
app.use("/api/v1/policies", policyRouter);

// ── Phase 12: Voucher Redemption ───────────────────────────────────
app.use("/api/v1/vouchers", voucherRedemptionRouter);

// ── API documentation ─────────────────────────────────────────────────
app.use("/api-docs", apiDocsRouter);

// ── Health checks ──────────────────────────────────────────────────────
app.get("/health", async (_req, res) => {
  const result = await getLiveness();
  res.json(result);
});

app.get("/ready", async (_req, res) => {
  const result = await getReadiness();
  res.status(result.status === "fail" ? 503 : 200).json(result);
});

app.get("/live", async (_req, res) => {
  const result = await getHealth();
  res.status(result.status === "fail" ? 503 : result.status === "warn" ? 200 : 200).json(result);
});

// ── Global error handler ──────────────────────────────────────────────
app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  if (err instanceof AuthorizationError) {
    return res.status(err.statusCode).json({ error: err.message });
  }
  if (err instanceof SyntaxError && "body" in err) {
    return res.status(400).json({ error: "Invalid JSON in request body" });
  }
  trackError({
    message: err.message,
    severity: "high",
    stack: err.stack,
    code: "UNHANDLED_ERROR",
  });
  res.status(500).json({ error: "Internal server error" });
});

export default app;
