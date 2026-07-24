import prisma from "./database.js";
import type { $Enums } from "../generated/prisma/index.js";

export type ProcessingStatus = $Enums.ProcessingStatus;
export type ProcessingStage = $Enums.ProcessingStage;

export async function createUploadJob(data: {
  fileName: string;
  filePath: string;
  fileSize?: number;
  mimeType: string;
  sourceId?: string;
}) {
  return prisma.uploadJob.create({ data });
}

export async function getUploadJob(id: string) {
  return prisma.uploadJob.findUnique({ where: { id } });
}

export async function listUploadJobs(status?: ProcessingStatus) {
  const where: Record<string, unknown> = {};
  if (status) where.status = status;
  return prisma.uploadJob.findMany({ where, orderBy: { createdAt: "desc" } });
}

export async function updateUploadJob(id: string, data: {
  status?: ProcessingStatus;
  stage?: ProcessingStage;
  progress?: number;
  error?: string;
  sourceId?: string;
  startedAt?: Date;
  completedAt?: Date;
}) {
  return prisma.uploadJob.update({ where: { id }, data });
}

export async function deleteUploadJob(id: string) {
  return prisma.uploadJob.delete({ where: { id } });
}