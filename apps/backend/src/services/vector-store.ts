import hnswlib from "hnswlib-node";
import process from "node:process";
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import type { Source } from "@teacher-assistant/shared";

const __dirname = dirname(fileURLToPath(import.meta.url));
const STORAGE_DIR = process.env.STORAGE_DIR ?? "./storage";
const VECTOR_DIR = join(__dirname, "..", "..", "..", "storage", "vectors");

interface VectorEntry {
  id: string;
  sourceId: string;
  notebookId: string;
  chunkIndex: number;
  text: string;
  embedding: Float32Array;
}

export class VectorStore {
  private index: hnswlib.HierarchicalNSW | null = null;
  private entries: VectorEntry[] = [];
  private dim = 384;
  private initialized = false;

  async initialize(): Promise<void> {
    if (this.initialized) return;

    if (!existsSync(VECTOR_DIR)) {
      mkdirSync(VECTOR_DIR, { recursive: true });
    }

    this.index = new hnswlib.HierarchicalNSW("cosine", this.dim);
    const indexPath = join(VECTOR_DIR, "index.bin");
    const entriesPath = join(VECTOR_DIR, "entries.json");

    if (existsSync(indexPath) && existsSync(entriesPath)) {
      this.index.readIndex(indexPath);
      this.entries = JSON.parse(readFileSync(entriesPath, "utf-8")).map((e: any) => ({
        ...e,
        embedding: new Float32Array(e.embedding),
      }));
    } else {
      this.index.initIndex(10000, 16, 100);
    }

    this.initialized = true;
  }

  private async getEmbedding(text: string): Promise<Float32Array> {
    const { pipeline } = await import("@xenova/transformers");
    const extractor = await pipeline(
      "feature-extraction",
      "Xenova/all-MiniLM-L6-v2"
    );
    const output = await extractor(text, { pooling: "mean", normalize: true });
    return output.data as Float32Array;
  }

  private chunkText(text: string, maxChunkSize = 500): string[] {
    const sentences = text.split(/(?<=[.!?])\s+/);
    const chunks: string[] = [];
    let current = "";

    for (const sentence of sentences) {
      if ((current + sentence).length > maxChunkSize && current) {
        chunks.push(current.trim());
        current = sentence;
      } else {
        current += (current ? " " : "") + sentence;
      }
    }
    if (current) chunks.push(current.trim());
    return chunks;
  }

  async addSource(source: Source, fullText: string): Promise<void> {
    await this.initialize();

    const chunks = this.chunkText(fullText);

    for (let i = 0; i < chunks.length; i++) {
      const embedding = await this.getEmbedding(chunks[i]);
      const entry: VectorEntry = {
        id: `${source.id}-chunk-${i}`,
        sourceId: source.id,
        notebookId: source.notebookId,
        chunkIndex: i,
        text: chunks[i],
        embedding,
      };

      const label = this.entries.length;
      this.index!.addPoint(Array.from(embedding), label);
      this.entries.push(entry);
    }

    this.persist();
  }

  async search(
    notebookId: string,
    query: string,
    topK = 5
  ): Promise<Array<{ text: string; sourceId: string; score: number }>> {
    await this.initialize();

    const queryEmbedding = await this.getEmbedding(query);
    const queryVec = Array.from(queryEmbedding);
    const results = this.index!.searchKnn(queryVec, topK * 2);

    const filtered: Array<{ text: string; sourceId: string; score: number }> = [];
    for (const idx of results.neighbors) {
      if (idx === -1) continue;
      const entry = this.entries[idx];
      if (entry.notebookId === notebookId) {
        filtered.push({
          text: entry.text,
          sourceId: entry.sourceId,
          score: 1 - results.distances[filtered.length],
        });
        if (filtered.length >= topK) break;
      }
    }
    return filtered;
  }

  async getSourcesForNotebook(notebookId: string): Promise<string[]> {
    await this.initialize();
    const sourceIds = new Set(
      this.entries.filter((e) => e.notebookId === notebookId).map((e) => e.sourceId)
    );
    return Array.from(sourceIds);
  }

  removeSource(sourceId: string): void {
    const toRemove = this.entries
      .map((e, i) => (e.sourceId === sourceId ? i : -1))
      .filter((i) => i !== -1);

    for (const idx of toRemove) {
      this.index!.markDelete(idx);
    }
    this.entries = this.entries.filter((e) => e.sourceId !== sourceId);
    this.persist();
  }

  private persist(): void {
    const indexPath = join(VECTOR_DIR, "index.bin");
    const entriesPath = join(VECTOR_DIR, "entries.json");
    this.index!.writeIndex(indexPath);
    writeFileSync(
      entriesPath,
      JSON.stringify(this.entries.map((e) => ({ ...e, embedding: Array.from(e.embedding) })))
    );
  }
}

export const vectorStore = new VectorStore();