import "dotenv/config";
import express from "express";
import cors from "cors";
import classesRouter from "./routes/classes";
import notebooksRouter from "./routes/notebooks";
import lessonsRouter from "./routes/lessons";
import studyAidsRouter from "./routes/study-aids";
import aiRouter from "./routes/ai";

const app = express();
const PORT = process.env.PORT ?? 4000;

app.use(cors());
app.use(express.json());

// Keep the /api/v1 prefix consistent with the original project's routing.
app.use("/api/v1/classes", classesRouter);
app.use("/api/v1/notebooks", notebooksRouter);
app.use("/api/v1/lessons", lessonsRouter);
app.use("/api/v1/lessons/:lessonId/study-aids", studyAidsRouter);
app.use("/api/v1/ai", aiRouter);

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.listen(PORT, () => {
  console.log(`Teacher Assistant API listening on http://localhost:${PORT}`);
});
