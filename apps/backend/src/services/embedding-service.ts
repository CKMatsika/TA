import { getDefaultAiProvider } from "./ai-provider.js";

export async function generateEmbedding(text: string): Promise<number[]> {
  const provider = getDefaultAiProvider();
  return provider.getEmbedding(text);
}

export async function generateBatchEmbeddings(texts: string[]): Promise<number[][]> {
  const provider = getDefaultAiProvider();
  const results: number[][] = [];
  for (const text of texts) {
    try {
      const embedding = await provider.getEmbedding(text);
      results.push(embedding);
    } catch {
      results.push(new Array(1536).fill(0));
    }
  }
  return results;
}

export function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length) return 0;
  let dotProduct = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dotProduct += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  return normA === 0 || normB === 0 ? 0 : dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
}

export function serializeEmbedding(embedding: number[]): Uint8Array {
  const float32 = new Float32Array(embedding);
  return new Uint8Array(float32.buffer);
}

export function deserializeEmbedding(data: Uint8Array): number[] {
  const float32 = new Float32Array(data.buffer, data.byteOffset, data.byteLength / 4);
  return Array.from(float32);
}
