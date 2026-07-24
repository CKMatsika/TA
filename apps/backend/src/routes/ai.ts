import { Router } from "express";
import type { AiQueryRequest, AiQueryResponse } from "@teacher-assistant/shared";
import { callDeepSeek, DeepSeekError } from "../lib/deepseek";

const router = Router();

/**
 * Source-grounded Q&A over a notebook's uploaded documents — the
 * NotebookLM-style core of the app.
 *
 * Currently calls DeepSeek directly with the question. To make answers
 * truly source-grounded:
 *   1. Retrieve the notebook's sources and their chunk embeddings from
 *      your vector store (pgvector, Pinecone, local index, etc).
 *   2. Run similarity search against `question` to get the top-k chunks.
 *   3. Pass ONLY those chunks as context in the system/user prompt below,
 *      instructing the model to answer solely from them and to cite
 *      which source each part of the answer came from.
 *   4. Map the model's citations to structured `AiCitation[]` entries.
 */
router.post("/query", async (req, res) => {
  const { notebookId, question } = req.body as AiQueryRequest;
  if (!notebookId || !question) {
    return res.status(400).json({ error: "notebookId and question are required" });
  }

  try {
    const answer = await callDeepSeek([
      {
        role: "system",
        content:
          "You are a teaching assistant answering questions for a teacher. " +
          "Once retrieval is wired up, answer ONLY using the provided notebook " +
          "source excerpts and cite which source each claim comes from. For now, " +
          "answer helpfully and note that no sources have been retrieved yet.",
      },
      { role: "user", content: question },
    ]);

    const response: AiQueryResponse = { answer, citations: [] };
    res.json(response);
  } catch (err) {
    const status = err instanceof DeepSeekError ? 502 : 500;
    res.status(status).json({ error: (err as Error).message });
  }
});

/**
 * Generate a resource (summary, quiz, worksheet, study guide, audio-overview
 * script) from a notebook's sources. Same retrieval-then-generate pattern
 * as /query, but returns a saved GeneratedResource.
 *
 * For the per-lesson study aids used by the child/parent home-study flow,
 * see POST /api/v1/lessons/:lessonId/study-aids instead.
 */
router.post("/generate", async (req, res) => {
  const { notebookId, kind } = req.body ?? {};
  if (!notebookId || !kind) {
    return res.status(400).json({ error: "notebookId and kind are required" });
  }

  res.status(501).json({
    error: "Not implemented — connect retrieval + generation pipeline here.",
  });
});

export default router;
