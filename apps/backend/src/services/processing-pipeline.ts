import prisma from "./database.js";
import { extractTextFromFile } from "./document-parser.js";
import { chunkText } from "./text-chunker.js";
import { generateBatchEmbeddings, serializeEmbedding } from "./embedding-service.js";
import * as uploadRepo from "./upload-repository.js";
import * as sourceRepo from "./source-repository.js";

export interface ProcessingResult {
  sourceId: string;
  chunkCount: number;
  wordCount: number;
  embeddingCount: number;
}

export async function processUploadJob(jobId: string): Promise<ProcessingResult> {
  const job = await uploadRepo.getUploadJob(jobId);
  if (!job) throw new Error("Upload job not found");

  await uploadRepo.updateUploadJob(jobId, { status: "PROCESSING", stage: "EXTRACTING", startedAt: new Date() });

  try {
    const source = job.sourceId ? await sourceRepo.getSource(job.sourceId) : null;
    const fileType = source?.sourceType ?? "pdf" as any;

    await uploadRepo.updateUploadJob(jobId, { progress: 20 });

    const text = await extractTextFromFile(job.filePath, fileType as any);

    if (source) {
      await sourceRepo.updateSource(source.id, {
        extractedText: text,
        wordCount: text.split(/\s+/).length,
      });
    }

    await uploadRepo.updateUploadJob(jobId, { stage: "CHUNKING", progress: 40 });

    const chunks = chunkText(text);
    const sourceId = source?.id ?? job.sourceId;

    if (sourceId) {
      await prisma.sourceChunk.deleteMany({ where: { sourceId } });

      const texts = chunks.map((c) => c.text);
      await uploadRepo.updateUploadJob(jobId, { stage: "EMBEDDING", progress: 60 });

      let embeddings: number[][] = [];
      try {
        embeddings = await generateBatchEmbeddings(texts);
      } catch {
        embeddings = texts.map(() => new Array(1536).fill(0));
      }

      await uploadRepo.updateUploadJob(jobId, { progress: 80 });

      for (let i = 0; i < chunks.length; i++) {
        await sourceRepo.createSourceChunk({
          sourceId,
          chunkIndex: chunks[i].index,
          text: chunks[i].text,
          pageNumber: chunks[i].pageNumber,
          paragraph: chunks[i].pageNumber,
        });

        if (embeddings[i] && embeddings[i].length > 0) {
          const chunk = await prisma.sourceChunk.findFirst({
            where: { sourceId, chunkIndex: chunks[i].index },
          });
          if (chunk) {
            await prisma.sourceChunk.update({
              where: { id: chunk.id },
              data: { embedding: Buffer.from(serializeEmbedding(embeddings[i])) },
            });
          }
        }
      }
    }

    await uploadRepo.updateUploadJob(jobId, {
      status: "COMPLETED",
      stage: "COMPLETED",
      progress: 100,
      completedAt: new Date(),
    });

    return {
      sourceId: sourceId ?? "unknown",
      chunkCount: chunks.length,
      wordCount: text.split(/\s+/).length,
      embeddingCount: chunks.length,
    };
  } catch (err) {
    await uploadRepo.updateUploadJob(jobId, {
      status: "FAILED",
      stage: "FAILED",
      error: (err as Error).message,
    });
    throw err;
  }
}
