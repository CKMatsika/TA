import { Router } from "express";
import prisma from "../services/database.js";
import { getDefaultAiProvider } from "../services/ai-provider.js";

const router = Router();

router.post("/", async (req, res) => {
  try {
    const { query, notebookId, sourceId, topK = 5 } = req.body;
    if (!query) return res.status(400).json({ error: "query required" });

    const provider = getDefaultAiProvider();
    let embedding: number[];
    try {
      embedding = await provider.getEmbedding(query);
    } catch {
      embedding = [];
    }

    let chunks: any[] = [];
    if (embedding.length > 0) {
      const where: Record<string, unknown> = {};
      if (sourceId) where.sourceId = sourceId;
      if (notebookId) {
        const sources = await prisma.source.findMany({
          where: { notebooks: { some: { id: notebookId } } },
          select: { id: true },
        });
        where.sourceId = { in: sources.map((s) => s.id) };
      }
      chunks = await prisma.sourceChunk.findMany({
        where: where as any,
        take: topK,
        orderBy: { chunkIndex: "asc" },
      });
    } else {
      if (notebookId) {
        const sources = await prisma.source.findMany({
          where: { notebooks: { some: { id: notebookId } } },
        });
        const allText = sources.map((s) => s.extractedText ?? "").join(" ").slice(0, 10000);
        const words = allText.split(/\s+/);
        const chunkSize = 200;
        chunks = [];
        for (let i = 0; i < words.length && chunks.length < topK; i += chunkSize) {
          chunks.push({
            id: `chunk-${i}`,
            text: words.slice(i, i + chunkSize).join(" "),
            sourceId: sources[0]?.id ?? null,
            chunkIndex: Math.floor(i / chunkSize),
          });
        }
      }
    }

    const context = chunks.map((c, i) => `[${i + 1}] ${c.text ?? ""}`).join("\n\n");

    const provider2 = getDefaultAiProvider();
    const answer = await provider2.chat([
      {
        role: "system",
        content:
          "You are a search assistant. Answer based ONLY on the provided context. " +
          "If the answer is not in the context, say so. Cite sources using [N] format.",
      },
      { role: "user", content: `Query: ${query}\n\nContext:\n${context}` },
    ]);

    res.json({
      query,
      chunks: chunks.map((c) => ({
        id: c.id,
        text: c.text?.slice(0, 500),
        sourceId: c.sourceId,
        chunkIndex: c.chunkIndex,
      })),
      answer,
    });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

export default router;