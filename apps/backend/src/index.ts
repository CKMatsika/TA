import "dotenv/config";
import express from "express";
import cors from "cors";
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
import prisma from "./services/database.js";

const app = express();
const PORT = process.env.PORT ?? 4000;

app.use(cors());
app.use(express.json({ limit: "50mb" }));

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

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

const server = app.listen(PORT, () => {
  console.log(`Teacher Assistant API listening on http://localhost:${PORT}`);
});

process.on("SIGTERM", async () => {
  await prisma.$disconnect();
  server.close();
});

process.on("SIGINT", async () => {
  await prisma.$disconnect();
  server.close();
});

export default app;