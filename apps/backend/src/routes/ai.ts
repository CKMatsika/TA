import { Router } from "express";
import type { AiQueryRequest, AiQueryResponse, GeneratedResource, AiCitation } from "@teacher-assistant/shared";
import { vectorStore } from "../services/vector-store.js";
import { v4 as uuid } from "uuid";

const router = Router();

const DEEPSEEK_BASE_URL = process.env.DEEPSEEK_BASE_URL ?? "https://api.deepseek.com";
const DEEPSEEK_MODEL = process.env.DEEPSEEK_MODEL ?? "deepseek-chat";

const generatedResources: GeneratedResource[] = [];

function buildCitations(results: Array<{ text: string; sourceId: string; score: number }>): AiCitation[] {
  return results.map((r, i) => ({
    sourceId: r.sourceId,
    sourceTitle: r.sourceId,
    excerpt: r.text.slice(0, 200),
    score: r.score,
  }));
}

async function callDeepSeek(messages: Array<{ role: string; content: string }>): Promise<string> {
  const apiKey = process.env.DEEPSEEK_API_KEY;
  if (!apiKey) {
    throw new Error("DEEPSEEK_API_KEY is not set on the server");
  }

  const completion = await fetch(`${DEEPSEEK_BASE_URL}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: DEEPSEEK_MODEL,
      messages,
      temperature: 0.2,
    }),
  });

  if (!completion.ok) {
    const errText = await completion.text();
    throw new Error(`DeepSeek error: ${errText}`);
  }

  const data = await completion.json();
  return data?.choices?.[0]?.message?.content ?? "No answer returned from the model.";
}

router.post("/query", async (req, res) => {
  const { notebookId, question } = req.body as AiQueryRequest;
  if (!notebookId || !question) {
    return res.status(400).json({ error: "notebookId and question are required" });
  }

  try {
    const results = await vectorStore.search(notebookId, question, 5);

    const context = results
      .map((r, i) => `[Source ${i + 1}: ${r.sourceId}]\n${r.text}`)
      .join("\n\n");

    const systemPrompt = `You are a teaching assistant answering questions for a teacher.
Answer ONLY using the provided source excerpts. Cite sources using [Source N] format.
If the answer cannot be found in the sources, say so clearly.
Keep answers concise and well-structured for teaching purposes.`;

    const userPrompt = `Question: ${question}\n\nSources:\n${context}\n\nAnswer the question using only the sources above.`;

    const answer = await callDeepSeek([
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ]);

    const response: AiQueryResponse = {
      answer,
      citations: buildCitations(results),
    };

    res.json(response);
  } catch (err) {
    console.error("AI query error:", err);
    res.status(500).json({ error: `Failed to process query: ${(err as Error).message}` });
  }
});

router.post("/generate", async (req, res) => {
  const { notebookId, kind } = req.body ?? {};
  if (!notebookId || !kind) {
    return res.status(400).json({ error: "notebookId and kind are required" });
  }

  const validKinds = ["summary", "quiz", "worksheet", "study_guide", "audio_overview"];
  if (!validKinds.includes(kind)) {
    return res.status(400).json({ error: `Invalid kind. Must be one of: ${validKinds.join(", ")}` });
  }

  try {
    const results = await vectorStore.search(notebookId, `Generate a ${kind.replace("_", " ")} from these materials`, 10);

    const context = results
      .map((r, i) => `[Source ${i + 1}: ${r.sourceId}]\n${r.text}`)
      .join("\n\n");

    const prompts: Record<string, string> = {
      summary: "Create a concise summary of the key concepts, formulas, and important points from these teaching materials. Organize by topic with clear headings.",
      quiz: "Generate a 10-question quiz with multiple choice and short answer questions based on the source material. Include an answer key with explanations.",
      worksheet: "Create a practice worksheet with 5-8 problems/exercises covering the main concepts. Include space for student work and an answer key.",
      study_guide: "Create a structured study guide with key concepts, formulas, definitions, and practice problems organized by topic.",
      audio_overview: "Write a script for a 5-minute audio overview of the material, suitable for a teacher to record. Use a conversational tone.",
    };

    const systemPrompt = `You are a teaching assistant creating educational resources from source materials.
Use ONLY the provided sources. Cite sources using [Source N] format.
Output well-structured, teacher-ready content.`;

    const userPrompt = `${prompts[kind]}\n\nSources:\n${context}`;

    const content = await callDeepSeek([
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ]);

    const resource: GeneratedResource = {
      id: uuid(),
      notebookId,
      kind,
      title: `${kind.replace("_", " ")} - ${new Date().toLocaleDateString()}`,
      content,
      citations: buildCitations(results),
      createdAt: new Date().toISOString(),
    };

    generatedResources.push(resource);
    res.status(201).json(resource);
  } catch (err) {
    console.error("AI generate error:", err);
    res.status(500).json({ error: `Failed to generate resource: ${(err as Error).message}` });
  }
});

router.get("/generated/:notebookId", (req, res) => {
  const { notebookId } = req.params;
  res.json(generatedResources.filter((r) => r.notebookId === notebookId));
});

export default router;