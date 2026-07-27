import prisma from "./database.js";
import crypto from "crypto";

export async function createAudioJob(params: {
  studentId?: string;
  text: string;
  voice?: string;
  speed?: number;
  format?: string;
}) {
  const textHash = crypto.createHash("sha256").update(params.text).digest("hex");

  const existing = await prisma.audioGenerationJob.findFirst({
    where: { textHash, status: { in: ["PENDING", "GENERATING", "COMPLETED"] } },
  });
  if (existing) return existing;

  return prisma.audioGenerationJob.create({
    data: {
      studentId: params.studentId,
      text: params.text,
      textHash,
      voice: params.voice ?? "default",
      speed: params.speed ?? 1.0,
      format: params.format ?? "mp3",
      status: "PENDING",
    },
  });
}

export async function getAudioJob(jobId: string) {
  return prisma.audioGenerationJob.findUnique({ where: { id: jobId } });
}

export async function listAudioJobs(studentId?: string, limit = 20) {
  const where: Record<string, unknown> = {};
  if (studentId) where.studentId = studentId;
  return prisma.audioGenerationJob.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: limit,
  });
}

export async function updateAudioJobStatus(
  jobId: string,
  status: string,
  result?: { outputPath?: string; durationMs?: number; fileSizeBytes?: number; provider?: string; model?: string; estimatedCost?: number; errorMessage?: string }
) {
  const data: Record<string, unknown> = { status };
  if (status === "COMPLETED") data.completedAt = new Date();
  if (result?.outputPath) data.outputPath = result.outputPath;
  if (result?.durationMs) data.durationMs = result.durationMs;
  if (result?.fileSizeBytes) data.fileSizeBytes = result.fileSizeBytes;
  if (result?.provider) data.provider = result.provider;
  if (result?.model) data.model = result.model;
  if (result?.estimatedCost) data.estimatedCost = result.estimatedCost;
  if (result?.errorMessage) data.errorMessage = result.errorMessage;

  return prisma.audioGenerationJob.update({ where: { id: jobId }, data });
}
