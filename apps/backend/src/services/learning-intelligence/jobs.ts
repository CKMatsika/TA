import prisma from "../database.js";
import { logger } from "../observability.js";

export async function createJob(jobType: string, scheduledAt?: Date) {
  const job = await prisma.analyticsJob.create({
    data: {
      jobType,
      status: "PENDING",
      progress: 0,
      totalItems: 0,
      processedItems: 0,
      failedItems: 0,
      retryCount: 0,
      maxRetries: 3,
      scheduledAt: scheduledAt ?? new Date(),
    },
  });

  logger.info({ jobId: job.id, jobType }, "Analytics job created");
  return job;
}

export async function startJob(id: string) {
  return prisma.analyticsJob.update({
    where: { id },
    data: {
      status: "RUNNING",
      startedAt: new Date(),
    },
  });
}

export async function completeJob(id: string, results?: any) {
  return prisma.analyticsJob.update({
    where: { id },
    data: {
      status: "COMPLETED",
      progress: 100,
      processedItems: results?.processedItems,
      failedItems: results?.failedItems,
      totalItems: results?.totalItems,
      metadata: results ? (results as any) : undefined,
      completedAt: new Date(),
    },
  });
}

export async function failJob(id: string, error: string) {
  return prisma.analyticsJob.update({
    where: { id },
    data: {
      status: "FAILED",
      errorMessage: error,
      completedAt: new Date(),
    },
  });
}

export async function retryJob(id: string) {
  const job = await prisma.analyticsJob.findUnique({ where: { id } });
  if (!job) throw new Error("Job not found");

  if (job.retryCount >= job.maxRetries) {
    throw new Error(`Job ${id} has reached maximum retry count (${job.maxRetries})`);
  }

  return prisma.analyticsJob.update({
    where: { id },
    data: {
      status: "RETRYING",
      retryCount: { increment: 1 },
      errorMessage: null,
      completedAt: null,
      startedAt: null,
    },
  });
}

export async function getPendingJobs() {
  return prisma.analyticsJob.findMany({
    where: {
      OR: [
        { status: "PENDING" },
        { status: "RETRYING" },
      ],
      scheduledAt: { lte: new Date() },
    },
    orderBy: { scheduledAt: "asc" },
  });
}

export async function getFailedJobs() {
  return prisma.analyticsJob.findMany({
    where: { status: "FAILED" },
    orderBy: { updatedAt: "desc" },
  });
}
