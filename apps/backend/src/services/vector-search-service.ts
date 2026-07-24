import prisma from "./database.js";
import { deserializeEmbedding, cosineSimilarity } from "./embedding-service.js";

export interface SearchResult {
  chunkId: string;
  sourceId: string;
  text: string;
  score: number;
  pageNumber?: number;
}

export async function vectorSearch(
  queryEmbedding: number[],
  options: {
    sourceIds?: string[];
    limit?: number;
    minScore?: number;
  } = {}
): Promise<SearchResult[]> {
  const limit = options.limit ?? 10;
  const minScore = options.minScore ?? 0.3;

  const where: Record<string, unknown> = { embedding: { not: null } };
  if (options.sourceIds?.length) {
    where.sourceId = { in: options.sourceIds };
  }

  const chunks = await prisma.sourceChunk.findMany({
    where,
    include: { source: { select: { id: true } } },
    take: 500,
  });

  const scored = chunks
    .map((chunk) => {
      const chunkEmbedding = chunk.embedding ? deserializeEmbedding(chunk.embedding as unknown as Uint8Array) : [];
      const score = chunkEmbedding.length > 0 ? cosineSimilarity(queryEmbedding, chunkEmbedding) : 0;
      return {
        chunkId: chunk.id,
        sourceId: chunk.sourceId,
        text: chunk.text,
        score,
        pageNumber: chunk.pageNumber ?? undefined,
      };
    })
    .filter((r) => r.score >= minScore)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);

  return scored;
}

export async function searchByText(
  query: string,
  options: {
    sourceIds?: string[];
    limit?: number;
  } = {}
): Promise<SearchResult[]> {
  const limit = options.limit ?? 10;

  const where: Record<string, unknown> = {};
  if (options.sourceIds?.length) {
    where.sourceId = { in: options.sourceIds };
  }

  const chunks = await prisma.sourceChunk.findMany({
    where,
    take: 200,
  });

  const queryLower = query.toLowerCase();
  const scored = chunks
    .map((chunk) => {
      const textLower = chunk.text.toLowerCase();
      let score = 0;
      const queryWords = queryLower.split(/\s+/);
      for (const word of queryWords) {
        if (word.length > 2 && textLower.includes(word)) {
          score += 1 / queryWords.length;
        }
      }
      return {
        chunkId: chunk.id,
        sourceId: chunk.sourceId,
        text: chunk.text,
        score: Math.min(score, 1),
        pageNumber: chunk.pageNumber ?? undefined,
      };
    })
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);

  return scored;
}
