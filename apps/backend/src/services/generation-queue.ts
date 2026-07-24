import prisma from "./database.js";
import { emitJobProgress, emitJobComplete, emitJobError } from "./websocket.js";

export async function createJob(data: {
  userId: string;
  resourceType: string;
  notebookId?: string;
  organisationId?: string;
  schoolId?: string;
  params?: string;
  provider?: string;
  model?: string;
}) {
  return prisma.generationJob.create({
    data: {
      userId: data.userId,
      resourceType: data.resourceType as any,
      notebookId: data.notebookId,
      organisationId: data.organisationId,
      params: data.params ?? "{}",
      provider: data.provider,
      model: data.model,
    },
  });
}

export async function updateJobStatus(
  id: string,
  status: string,
  extras?: {
    progress?: number;
    stage?: string;
    error?: string;
    errorDetails?: string;
    resultJson?: string;
    tokenInput?: number;
    tokenOutput?: number;
    estimatedCost?: number;
  }
) {
  const data: Record<string, unknown> = { status, lastAttemptAt: new Date() };
  if (extras?.progress !== undefined) data.progress = extras.progress;
  if (extras?.stage) data.stage = extras.stage;
  if (extras?.error) data.error = extras.error;
  if (extras?.errorDetails) data.errorDetails = extras.errorDetails;
  if (extras?.resultJson) data.resultJson = extras.resultJson;
  if (extras?.tokenInput !== undefined) data.tokenInput = extras.tokenInput;
  if (extras?.tokenOutput !== undefined) data.tokenOutput = extras.tokenOutput;
  if (extras?.estimatedCost !== undefined) data.estimatedCost = extras.estimatedCost;

  await prisma.generationJob.update({ where: { id }, data });

  await prisma.generationJobEvent.create({
    data: {
      jobId: id,
      stage: status,
      message: extras?.error ?? `Status changed to ${status}`,
    },
  });

  emitJobProgress(id, {
    jobId: id,
    status,
    progress: extras?.progress ?? 0,
    stage: extras?.stage,
    error: extras?.error,
  });

  return prisma.generationJob.findUnique({ where: { id } });
}

export async function getJob(id: string) {
  return prisma.generationJob.findUnique({
    where: { id },
    include: { events: { orderBy: { createdAt: "asc" } } },
  });
}

export async function listJobs(filters?: {
  userId?: string;
  status?: string;
  resourceType?: string;
  page?: number;
  pageSize?: number;
}) {
  const where: Record<string, unknown> = {};
  if (filters?.userId) where.userId = filters.userId;
  if (filters?.status) where.status = filters.status;
  if (filters?.resourceType) where.resourceType = filters.resourceType;
  const page = filters?.page ?? 1;
  const pageSize = filters?.pageSize ?? 20;
  const [items, total] = await Promise.all([
    prisma.generationJob.findMany({
      where,
      include: { events: { orderBy: { createdAt: "desc" }, take: 5 } },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.generationJob.count({ where }),
  ]);
  return { items, total, page, pageSize, totalPages: Math.ceil(total / pageSize) };
}

export async function retryJob(id: string) {
  const job = await prisma.generationJob.findUnique({ where: { id } });
  if (!job) throw new Error("Job not found");
  if (job.retryCount >= job.maxRetries) throw new Error("Max retries exceeded");

  return prisma.generationJob.update({
    where: { id },
    data: {
      status: "QUEUED" as any,
      retryCount: { increment: 1 },
      error: null,
      errorDetails: null,
      events: {
        create: { stage: "RETRY", message: `Retry attempt ${job.retryCount + 1}` },
      },
    },
  });
}

export async function cancelJob(id: string) {
  return updateJobStatus(id, "CANCELLED");
}

export async function completeJob(
  id: string,
  resultJson: string,
  usage?: { tokenInput?: number; tokenOutput?: number; estimatedCost?: number }
) {
  const job = await prisma.generationJob.update({
    where: { id },
    data: {
      status: "COMPLETE" as any,
      progress: 100,
      resultJson,
      completedAt: new Date(),
      tokenInput: usage?.tokenInput ?? 0,
      tokenOutput: usage?.tokenOutput ?? 0,
      estimatedCost: usage?.estimatedCost ?? 0,
      events: {
        create: { stage: "COMPLETE", message: "Generation completed successfully" },
      },
    },
  });

  emitJobComplete(id, { jobId: id, status: "COMPLETE", result: JSON.parse(resultJson) });
  return job;
}

export async function failJob(id: string, error: string, errorDetails?: string) {
  const job = await prisma.generationJob.update({
    where: { id },
    data: {
      status: "FAILED" as any,
      error,
      errorDetails,
      lastAttemptAt: new Date(),
      events: {
        create: { stage: "FAILED", message: error },
      },
    },
  });

  emitJobError(id, { jobId: id, error });
  return job;
}

export async function getNextQueuedJob() {
  return prisma.generationJob.findFirst({
    where: { status: "QUEUED" as any },
    orderBy: { createdAt: "asc" },
  });
}
