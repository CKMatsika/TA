import "dotenv/config";
import app from "./app.js";
import { initSocket } from "./services/websocket.js";
import prisma from "./services/database.js";
import { logger } from "./services/observability.js";
import { trackError } from "./services/error-tracker.js";
import { seedQualityChecks } from "./services/content-studio.js";

const PORT = process.env.PORT ?? 4000;

process.on("unhandledRejection", (reason) => {
  trackError({
    message: reason instanceof Error ? reason.message : String(reason),
    severity: "critical",
    stack: reason instanceof Error ? reason.stack : undefined,
    code: "UNHANDLED_REJECTION",
  });
});

process.on("uncaughtException", (err) => {
  trackError({
    message: err.message,
    severity: "critical",
    stack: err.stack,
    code: "UNCAUGHT_EXCEPTION",
  });
  process.exit(1);
});

const server = app.listen(PORT, () => {
  logger.info({ port: PORT }, `Teacher Assistant API listening on http://localhost:${PORT}`);
  seedQualityChecks().catch((err) => logger.warn({ err }, "quality check seeding skipped"));
});

initSocket(server);

process.on("SIGTERM", async () => {
  logger.info("SIGTERM received, shutting down gracefully");
  await prisma.$disconnect();
  server.close();
});

process.on("SIGINT", async () => {
  logger.info("SIGINT received, shutting down gracefully");
  await prisma.$disconnect();
  server.close();
});

export default app;
