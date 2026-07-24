import prisma from "./database.js";
import type {
  ResourceType,
  ResourceStatus,
  ReviewStatus,
  PublicationStatus,
  Visibility,
} from "../generated/prisma/index.js";

type ResourceFilter = {
  notebookId?: string;
  lessonId?: string;
  resourceType?: string;
  status?: string;
  reviewStatus?: string;
  creatorId?: string;
  subjectId?: string;
};

type ResourceListOptions = {
  page?: number;
  pageSize?: number;
} & ResourceFilter;

const includeFull = {
  versions: true,
  sourceRefs: { include: { source: true } },
  citations: true,
  reviews: true,
  publicationRecord: true,
  creator: { select: { id: true, name: true, email: true } },
} as const;

export async function createResource(data: {
  notebookId: string;
  lessonId?: string;
  resourceType: string;
  title: string;
  description?: string;
  language?: string;
  contentJson?: string;
  plainText?: string;
  creatorId: string;
  organisationId?: string;
  schoolId?: string;
  aiProvider?: string;
  aiModel?: string;
  promptVersion?: string;
  generationParams?: string;
  generationJobId?: string;
}) {
  return prisma.generatedResource.create({
    data: {
      notebookId: data.notebookId,
      lessonId: data.lessonId,
      resourceType: data.resourceType as any,
      title: data.title,
      description: data.description,
      language: data.language ?? "en",
      contentJson: data.contentJson ?? "{}",
      plainText: data.plainText,
      status: "DRAFT",
      reviewStatus: "PENDING",
      publicationStatus: "NOT_PUBLISHED",
      visibility: "PRIVATE",
      version: 1,
      creatorId: data.creatorId,
      organisationId: data.organisationId,
      schoolId: data.schoolId,
      aiProvider: data.aiProvider,
      aiModel: data.aiModel,
      promptVersion: data.promptVersion,
      generationParams: data.generationParams ?? "{}",
      generationJobId: data.generationJobId,
    },
    include: includeFull,
  });
}

export async function getResource(id: string) {
  return prisma.generatedResource.findUnique({
    where: { id },
    include: includeFull,
  });
}

export async function listResources(filters?: ResourceListOptions) {
  const page = filters?.page ?? 1;
  const pageSize = filters?.pageSize ?? 20;

  const where: Record<string, unknown> = {};
  if (filters?.notebookId) where.notebookId = filters.notebookId;
  if (filters?.lessonId) where.lessonId = filters.lessonId;
  if (filters?.resourceType) where.resourceType = filters.resourceType;
  if (filters?.status) where.status = filters.status;
  if (filters?.reviewStatus) where.reviewStatus = filters.reviewStatus;
  if (filters?.creatorId) where.creatorId = filters.creatorId;
  if (filters?.subjectId) where.subjectId = filters.subjectId;

  const [items, total] = await Promise.all([
    prisma.generatedResource.findMany({
      where,
      include: { creator: { select: { id: true, name: true } } },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.generatedResource.count({ where }),
  ]);

  return { items, total, page, pageSize, totalPages: Math.ceil(total / pageSize) };
}

export async function updateResource(id: string, data: {
  title?: string;
  description?: string;
  contentJson?: string;
  plainText?: string;
  language?: string;
}) {
  return prisma.generatedResource.update({
    where: { id },
    data,
  });
}

export async function updateResourceStatus(id: string, status: string) {
  return prisma.generatedResource.update({
    where: { id },
    data: { status: status as any },
  });
}

export async function submitForReview(id: string) {
  return prisma.generatedResource.update({
    where: { id },
    data: { status: "IN_REVIEW", reviewStatus: "PENDING" },
  });
}

export async function requestChanges(id: string, comment: string) {
  await prisma.$transaction([
    prisma.generatedResource.update({
      where: { id },
      data: { status: "CHANGES_REQUESTED" },
    }),
    prisma.contentReview.create({
      data: {
        resourceId: id,
        reviewerId: "system",
        status: "CHANGES_REQUESTED",
        comment,
      },
    }),
  ]);
  return prisma.generatedResource.findUnique({ where: { id }, include: includeFull });
}

export async function approveResource(id: string, reviewerId: string, comment?: string) {
  await prisma.$transaction([
    prisma.generatedResource.update({
      where: { id },
      data: {
        status: "APPROVED",
        reviewStatus: "APPROVED",
        approvedById: reviewerId,
        approvedAt: new Date(),
      },
    }),
    prisma.contentReview.create({
      data: {
        resourceId: id,
        reviewerId,
        status: "APPROVED",
        comment,
      },
    }),
  ]);
  return prisma.generatedResource.findUnique({ where: { id }, include: includeFull });
}

export async function rejectResource(id: string, reviewerId: string, comment: string) {
  await prisma.$transaction([
    prisma.generatedResource.update({
      where: { id },
      data: { status: "DRAFT", reviewStatus: "REJECTED" },
    }),
    prisma.contentReview.create({
      data: {
        resourceId: id,
        reviewerId,
        status: "REJECTED",
        comment,
      },
    }),
  ]);
  return prisma.generatedResource.findUnique({ where: { id }, include: includeFull });
}

export async function publishResource(id: string, publishedById: string, notes?: string) {
  const resource = await prisma.generatedResource.findUniqueOrThrow({
    where: { id },
    select: { status: true, version: true },
  });
  if (resource.status !== "APPROVED") {
    throw new Error("Only APPROVED resources can be published");
  }
  await prisma.$transaction([
    prisma.generatedResource.update({
      where: { id },
      data: {
        status: "PUBLISHED",
        publicationStatus: "PUBLISHED",
        publishedAt: new Date(),
      },
    }),
    prisma.publicationRecord.create({
      data: {
        resourceId: id,
        publishedById,
        version: resource.version,
        notes,
      },
    }),
  ]);
  return prisma.generatedResource.findUnique({ where: { id }, include: includeFull });
}

export async function archiveResource(id: string) {
  return prisma.generatedResource.update({
    where: { id },
    data: { status: "ARCHIVED", archivedAt: new Date() },
  });
}

export async function createVersion(
  resourceId: string,
  contentJson: string,
  plainText: string,
  title: string,
  changedById: string,
  changeNote?: string
) {
  const resource = await prisma.generatedResource.findUniqueOrThrow({
    where: { id: resourceId },
    select: { version: true, contentJson: true, plainText: true, title: true },
  });
  const nextVersion = resource.version + 1;
  await prisma.$transaction([
    prisma.generatedResourceVersion.create({
      data: {
        resourceId,
        version: resource.version,
        contentJson: resource.contentJson,
        plainText: resource.plainText ?? "",
        title: resource.title,
        changedById,
        changeNote,
      },
    }),
    prisma.generatedResource.update({
      where: { id: resourceId },
      data: { version: nextVersion, contentJson, plainText, title },
    }),
  ]);
  return prisma.generatedResource.findUnique({ where: { id: resourceId }, include: includeFull });
}

export async function addCitation(data: {
  resourceId: string;
  sourceId: string;
  sourceChunkId?: string;
  excerpt: string;
  pageNumber?: number;
  paragraph?: number;
  section?: string;
  confidence?: number;
}) {
  return prisma.resourceCitation.create({ data });
}

export async function addSourceRef(data: {
  resourceId: string;
  sourceId: string;
  chunkCount?: number;
}) {
  return prisma.generatedResourceSource.create({
    data: { ...data, chunkCount: data.chunkCount ?? 0 },
  });
}

export async function getVersionHistory(resourceId: string) {
  return prisma.generatedResourceVersion.findMany({
    where: { resourceId },
    orderBy: { version: "desc" },
  });
}

export async function getReviewHistory(resourceId: string) {
  return prisma.contentReview.findMany({
    where: { resourceId },
    orderBy: { createdAt: "desc" },
  });
}

export async function getPublishedResourceForLesson(lessonId: string) {
  return prisma.generatedResource.findMany({
    where: { lessonId, status: "PUBLISHED" as any },
    include: includeFull,
    orderBy: { publishedAt: "desc" },
  });
}

export async function getPublishedResourceForNotebook(notebookId: string) {
  return prisma.generatedResource.findMany({
    where: { notebookId, status: "PUBLISHED" as any },
    include: includeFull,
    orderBy: { publishedAt: "desc" },
  });
}

export async function searchResources(query: string, filters?: {
  resourceType?: string;
  status?: string;
  creatorId?: string;
  subjectId?: string;
}) {
  const where: Record<string, unknown> = {
    OR: [
      { title: { contains: query, mode: "insensitive" } },
      { description: { contains: query, mode: "insensitive" } },
      { plainText: { contains: query, mode: "insensitive" } },
    ],
  };
  if (filters?.resourceType) where.resourceType = filters.resourceType;
  if (filters?.status) where.status = filters.status;
  if (filters?.creatorId) where.creatorId = filters.creatorId;
  if (filters?.subjectId) where.subjectId = filters.subjectId;
  return prisma.generatedResource.findMany({
    where,
    include: { creator: { select: { id: true, name: true } } },
    orderBy: { createdAt: "desc" },
  });
}
