import prisma from "./database.js";
import type { $Enums } from "../generated/prisma/index.js";

export type SourceType = $Enums.SourceType;
export type ApprovalStatus = $Enums.ApprovalStatus;

export async function listSources(filters?: {
  subjectId?: string;
  topicId?: string;
  gradeLevelId?: string;
  ownerId?: string;
  approvalStatus?: ApprovalStatus;
  search?: string;
}) {
  const where: Record<string, unknown> = {};
  if (filters?.subjectId) where.subjectId = filters.subjectId;
  if (filters?.topicId) where.topicId = filters.topicId;
  if (filters?.gradeLevelId) where.gradeLevelId = filters.gradeLevelId;
  if (filters?.ownerId) where.ownerId = filters.ownerId;
  if (filters?.approvalStatus) where.approvalStatus = filters.approvalStatus;
  if (filters?.search) {
    where.OR = [
      { title: { contains: filters.search, mode: "insensitive" } },
      { description: { contains: filters.search, mode: "insensitive" } },
      { tags: { has: filters.search } },
    ];
  }
  return prisma.source.findMany({
    where,
    include: { subject: true, topic: true, subTopic: true, gradeLevel: true },
    orderBy: { uploadedAt: "desc" },
  });
}

export async function getSource(id: string) {
  return prisma.source.findUnique({
    where: { id },
    include: { subject: true, topic: true, subTopic: true, gradeLevel: true, chunks: true, uploadJobs: true },
  });
}

export async function createSource(data: {
  title: string;
  description?: string;
  subjectId?: string;
  topicId?: string;
  subTopicId?: string;
  gradeLevelId?: string;
  ownerId: string;
  ownerType?: string;
  language?: string;
  fileName: string;
  filePath: string;
  fileSize?: number;
  mimeType: string;
  extractedText?: string;
  wordCount?: number;
  sourceType: SourceType;
  tags?: string[];
}) {
  return prisma.source.create({
    data: {
      ...data,
      ownerType: data.ownerType ?? "teacher",
      language: data.language ?? "en",
      tags: data.tags ?? [],
    },
  });
}

export async function updateSource(id: string, data: {
  title?: string;
  description?: string;
  approvalStatus?: ApprovalStatus;
  tags?: string[];
  extractedText?: string;
  wordCount?: number;
}) {
  return prisma.source.update({ where: { id }, data });
}

export async function deleteSource(id: string) {
  return prisma.source.delete({ where: { id } });
}

export async function createSourceChunk(data: {
  sourceId: string;
  chunkIndex: number;
  text: string;
  pageNumber?: number;
  paragraph?: number;
}) {
  return prisma.sourceChunk.create({ data });
}

export async function listSourceChunks(sourceId: string) {
  return prisma.sourceChunk.findMany({
    where: { sourceId },
    orderBy: { chunkIndex: "asc" },
  });
}