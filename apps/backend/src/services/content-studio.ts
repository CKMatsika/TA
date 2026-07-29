import prisma from "./database.js";
import { logger } from "./observability.js";

// ── Types ──────────────────────────────────────────────────────────────

export interface DashboardStats {
  totalDrafts: number;
  pendingReview: number;
  returnedDrafts: number;
  approvedContent: number;
  publishedContent: number;
  archivedContent: number;
  recentActivity: ActivityEntry[];
  templates: number;
}

export interface ActivityEntry {
  id: string;
  action: string;
  entityType: string;
  entityId: string;
  title: string;
  userId: string;
  createdAt: Date;
}

// ── Section 1: Dashboard & Activity ────────────────────────────────────

export async function getDashboardStats(userId: string): Promise<DashboardStats> {
  const [totalDrafts, pendingReview, returnedDrafts, approvedContent, publishedContent, archivedContent, templates, recentEntries] = await Promise.all([
    prisma.curriculumLesson.count({ where: { status: "DRAFT", createdById: userId } }),
    prisma.curriculumLesson.count({ where: { status: "IN_REVIEW" } }),
    prisma.curriculumLesson.count({ where: { status: "CHANGES_REQUESTED", createdById: userId } }),
    prisma.curriculumLesson.count({ where: { status: "APPROVED" } }),
    prisma.curriculumLesson.count({ where: { status: "PUBLISHED" } }),
    prisma.curriculumLesson.count({ where: { status: "ARCHIVED" } }),
    prisma.contentTemplate.count(),
    prisma.contentAuditEvent.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
  ]);

  return {
    totalDrafts, pendingReview, returnedDrafts, approvedContent, publishedContent, archivedContent,
    templates,
    recentActivity: recentEntries.map(e => ({
      id: e.id, action: e.action, entityType: e.entityType, entityId: e.entityId,
      title: "", userId: e.userId, createdAt: e.createdAt,
    })),
  };
}

export async function getContentByStatus(status: string, userId: string, page = 1, pageSize = 20) {
  const where: any = { status };
  if (["DRAFT", "CHANGES_REQUESTED"].includes(status)) where.createdById = userId;
  const [items, total] = await Promise.all([
    prisma.curriculumLesson.findMany({
      where,
      include: { authority: true, subject: true },
      orderBy: { updatedAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.curriculumLesson.count({ where }),
  ]);
  return { items, total, page, pageSize, totalPages: Math.ceil(total / pageSize) };
}

export async function getRecentActivity(userId: string, limit = 20): Promise<ActivityEntry[]> {
  const entries = await prisma.contentAuditEvent.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: limit,
  });
  return entries.map(e => ({
    id: e.id, action: e.action, entityType: e.entityType, entityId: e.entityId,
    title: "", userId: e.userId, createdAt: e.createdAt,
  }));
}

// ── Section 2: Curriculum Lesson CRUD ──────────────────────────────────

export async function createLesson(data: {
  authorityId: string; subjectId: string; unitName: string; unitCode: string;
  topicName: string; topicCode: string; lessonNumber: number; title: string;
  objectives?: string[]; keyVocabulary?: string[]; prerequisites?: string[];
  estimatedDuration?: number; difficulty?: string; createdById: string;
}) {
  const code = `${data.unitCode}-TOPIC${data.topicCode}-LESSON${data.lessonNumber}`;
  const lesson = await prisma.curriculumLesson.create({
    data: {
      curriculumCode: code,
      authorityId: data.authorityId,
      subjectId: data.subjectId,
      unitName: data.unitName, unitCode: data.unitCode,
      topicName: data.topicName, topicCode: data.topicCode,
      lessonNumber: data.lessonNumber, title: data.title,
      objectives: JSON.stringify(data.objectives ?? []),
      keyVocabulary: JSON.stringify(data.keyVocabulary ?? []),
      prerequisites: JSON.stringify(data.prerequisites ?? []),
      estimatedDuration: data.estimatedDuration ?? 45,
      difficulty: data.difficulty ?? "medium",
      createdById: data.createdById,
    },
  });
  await logAudit(data.createdById, "create", "lesson", lesson.id, { title: data.title });
  reindexContent("lesson", lesson.id).catch(() => {});
  return lesson;
}

export async function getLesson(lessonId: string) {
  return prisma.curriculumLesson.findUnique({
    where: { id: lessonId },
    include: {
      authority: true, subject: true, sections: { orderBy: { sortOrder: "asc" } },
      versions: { orderBy: { version: "desc" } },
      reviews: { orderBy: { createdAt: "desc" } },
      analytics: true, improvementReqs: true,
    },
  });
}

export async function updateLesson(lessonId: string, data: Record<string, any>, userId: string) {
  const existing = await prisma.curriculumLesson.findUniqueOrThrow({ where: { id: lessonId } });
  const newVersion = existing.version + 1;
  await prisma.curriculumLessonVersion.create({
    data: {
      lessonId, version: existing.version, contentJson: existing.contentJson,
      plainText: existing.plainText, title: existing.title, changedById: userId,
      changeNote: `Auto-saved before update to v${newVersion}`,
    },
  });
  const updateData: any = { ...data, version: newVersion };
  const updated = await prisma.curriculumLesson.update({
    where: { id: lessonId },
    data: updateData,
  });
  await logAudit(userId, "edit", "lesson", lessonId, data);
  reindexContent("lesson", lessonId).catch(() => {});
  return updated;
}

export async function deleteLesson(lessonId: string, userId: string) {
  await prisma.curriculumLesson.update({
    where: { id: lessonId },
    data: { status: "ARCHIVED", archivedAt: new Date() },
  });
  await logAudit(userId, "archive", "lesson", lessonId, {});
}

// ── Section 5: Lesson Builder (Sections) ───────────────────────────────

export async function upsertSection(lessonId: string, data: {
  sectionType: string; sortOrder: number; title?: string; contentJson?: string; mediaIds?: string[];
}) {
  const existing = await prisma.lessonSection.findFirst({
    where: { lessonId, sectionType: data.sectionType as any },
  });
  if (existing) {
    return prisma.lessonSection.update({
      where: { id: existing.id },
      data: { sortOrder: data.sortOrder, title: data.title, contentJson: data.contentJson, mediaIds: data.mediaIds ?? [] },
    });
  }
  return prisma.lessonSection.create({
    data: { lessonId, sectionType: data.sectionType as any, sortOrder: data.sortOrder, title: data.title, contentJson: data.contentJson, mediaIds: data.mediaIds ?? [] },
  });
}

export async function deleteSection(sectionId: string) {
  await prisma.lessonSection.delete({ where: { id: sectionId } });
}

export async function reorderSections(lessonId: string, sectionIds: string[]) {
  await prisma.$transaction(
    sectionIds.map((id, idx) => prisma.lessonSection.update({ where: { id }, data: { sortOrder: idx } }))
  );
}

// ── Section 3: Source Library — Enhanced ────────────────────────────────

export async function createSource(data: {
  title: string; description?: string; author?: string; publisher?: string;
  year?: number; license?: string; isbn?: string;
  fileName: string; filePath: string; mimeType: string; fileSize?: number;
  sourceType: string; language?: string; tags?: string[]; ownerId: string;
  subjectId?: string; topicId?: string;
}) {
  const createData: any = {
    title: data.title, fileName: data.fileName, filePath: data.filePath,
    mimeType: data.mimeType, sourceType: data.sourceType, ownerId: data.ownerId,
    ownerType: "specialist", tags: data.tags ?? [],
  };
  for (const field of ["description","author","publisher","year","license","isbn","fileSize","language","subjectId","topicId"] as const) {
    if ((data as any)[field] !== undefined) createData[field] = (data as any)[field];
  }
  return prisma.source.create({ data: createData });
}

export async function listSources(params: { subjectId?: string; approvalStatus?: string; search?: string; page?: number; pageSize?: number }) {
  const where: any = {};
  if (params.subjectId) where.subjectId = params.subjectId;
  if (params.approvalStatus) where.approvalStatus = params.approvalStatus;
  if (params.search) where.OR = [{ title: { contains: params.search, mode: "insensitive" } }, { description: { contains: params.search, mode: "insensitive" } }];
  const [items, total] = await Promise.all([
    prisma.source.findMany({ where, orderBy: { updatedAt: "desc" }, skip: ((params.page ?? 1) - 1) * (params.pageSize ?? 20), take: params.pageSize ?? 20 }),
    prisma.source.count({ where }),
  ]);
  return { items, total, page: params.page ?? 1, pageSize: params.pageSize ?? 20, totalPages: Math.ceil(total / (params.pageSize ?? 20)) };
}

// ── Section 6: Multimedia / Media Library ──────────────────────────────

export async function createMediaAsset(data: {
  title: string; description?: string; mediaType: string; fileName: string;
  filePath: string; mimeType: string; fileSize?: number; durationSecs?: number;
  width?: number; height?: number; url?: string; thumbnailUrl?: string;
  captions?: string; transcript?: string; altText?: string; language?: string;
  copyright?: string; license?: string; tags?: string[]; uploadedById: string;
}) {
  return prisma.mediaAsset.create({ data: { ...data, mediaType: data.mediaType as any, tags: data.tags ?? [], language: data.language ?? "en" } });
}

export async function listMediaAssets(params: { mediaType?: string; approvalStatus?: string; search?: string; page?: number; pageSize?: number }) {
  const where: any = {};
  if (params.mediaType) where.mediaType = params.mediaType;
  if (params.approvalStatus) where.approvalStatus = params.approvalStatus;
  if (params.search) where.title = { contains: params.search, mode: "insensitive" };
  const [items, total] = await Promise.all([
    prisma.mediaAsset.findMany({ where, orderBy: { updatedAt: "desc" }, skip: ((params.page ?? 1) - 1) * (params.pageSize ?? 20), take: params.pageSize ?? 20 }),
    prisma.mediaAsset.count({ where }),
  ]);
  return { items, total, page: params.page ?? 1, pageSize: params.pageSize ?? 20, totalPages: Math.ceil(total / (params.pageSize ?? 20)) };
}

// ── Section 7: Review Workflow ─────────────────────────────────────────

export async function submitForReview(lessonId: string, userId: string, assigneeIds?: string[]) {
  const lesson = await prisma.curriculumLesson.update({
    where: { id: lessonId },
    data: { status: "SUBMITTED" },
  });
  if (assigneeIds && assigneeIds.length > 0) {
    for (const reviewerId of assigneeIds) {
      await prisma.contentReviewAssignment.create({
        data: { resourceId: lessonId, resourceType: "lesson", reviewerId, reviewType: "PEER_REVIEW" },
      });
      await createNotification(reviewerId, "review_assigned", "Review Assignment", `You have been assigned to review "${lesson.title}"`);
    }
  }
  await logAudit(userId, "submit", "lesson", lessonId, { assigneeCount: assigneeIds?.length ?? 0 });
  return lesson;
}

export async function assignReviewers(lessonId: string, reviewerIds: string[], reviewType: string, assignedById: string) {
  const lesson = await prisma.curriculumLesson.findUniqueOrThrow({ where: { id: lessonId } });
  for (const reviewerId of reviewerIds) {
    const existing = await prisma.contentReviewAssignment.findFirst({
      where: { resourceId: lessonId, resourceType: "lesson", reviewerId },
    });
    if (existing) {
      await prisma.contentReviewAssignment.update({ where: { id: existing.id }, data: { reviewType: reviewType as any, status: "PENDING" } });
    } else {
      await prisma.contentReviewAssignment.create({ data: { resourceId: lessonId, resourceType: "lesson", reviewerId, reviewType: reviewType as any } });
    }
    await createNotification(reviewerId, "review_assigned", "Review Assignment", `You have been assigned to review "${lesson.title}"`);
  }
  await logAudit(assignedById, "assign_reviewers", "lesson", lessonId, { reviewerIds, reviewType });
  return { assigned: reviewerIds.length };
}

export async function addReview(data: {
  lessonId: string; reviewType: string; reviewerId: string; decision: string;
  comment?: string; sectionRef?: string;
}) {
  const review = await prisma.lessonReview.create({
    data: {
      lessonId: data.lessonId, reviewType: data.reviewType as any,
      reviewerId: data.reviewerId, decision: data.decision as any,
      comment: data.comment, sectionRef: data.sectionRef,
    },
  });
  await logAudit(data.reviewerId, "review", "lesson", data.lessonId, { decision: data.decision, reviewType: data.reviewType });

  if (data.decision === "APPROVED") {
    const reviews = await prisma.lessonReview.findMany({ where: { lessonId: data.lessonId, reviewType: data.reviewType as any } });
    const allApproved = reviews.every(r => r.decision === "APPROVED");
    if (allApproved) {
      await prisma.curriculumLesson.update({ where: { id: data.lessonId }, data: { status: "APPROVED" } });
      const lesson = await prisma.curriculumLesson.findUnique({ where: { id: data.lessonId } });
      if (lesson) await createNotification(lesson.createdById, "review_approved", "Content Approved", `"${lesson.title}" has been approved`);
    }
  } else if (data.decision === "RETURNED") {
    await prisma.curriculumLesson.update({ where: { id: data.lessonId }, data: { status: "RETURNED" } });
    const lesson = await prisma.curriculumLesson.findUnique({ where: { id: data.lessonId } });
    if (lesson) await createNotification(lesson.createdById, "review_returned", "Content Returned", `"${lesson.title}" has been returned for revisions`);
  } else if (data.decision === "CHANGES_REQUESTED" || data.decision === "REJECTED") {
    await prisma.curriculumLesson.update({ where: { id: data.lessonId }, data: { status: "CHANGES_REQUESTED" } });
    const lesson = await prisma.curriculumLesson.findUnique({ where: { id: data.lessonId } });
    if (data.decision === "REJECTED" && lesson) {
      await createNotification(lesson.createdById, "review_rejected", "Content Rejected", `"${lesson.title}" was not approved`);
    }
  }

  await prisma.contentReviewAssignment.updateMany({
    where: { resourceId: data.lessonId, resourceType: "lesson", reviewerId: data.reviewerId },
    data: { status: data.decision as any, completedAt: new Date() },
  });

  return review;
}

export async function getReviewQueue(params: { reviewType?: string; reviewerId?: string; page?: number; pageSize?: number }) {
  const where: any = { lesson: { status: { in: ["SUBMITTED", "IN_REVIEW"] } } };
  if (params.reviewType) where.reviewType = params.reviewType;
  if (params.reviewerId) where.reviewerId = params.reviewerId;
  const [items, total] = await Promise.all([
    prisma.lessonReview.findMany({
      where, include: { lesson: { include: { authority: true, subject: true } } },
      orderBy: { createdAt: "asc" },
      skip: ((params.page ?? 1) - 1) * (params.pageSize ?? 20),
      take: params.pageSize ?? 20,
    }),
    prisma.lessonReview.count({ where }),
  ]);
  return { items, total, page: params.page ?? 1, pageSize: params.pageSize ?? 20, totalPages: Math.ceil(total / (params.pageSize ?? 20)) };
}

// ── Version Comparison ─────────────────────────────────────────────────

export async function compareVersions(lessonId: string, v1: number, v2: number) {
  const [a, b] = await Promise.all([
    prisma.curriculumLessonVersion.findFirstOrThrow({ where: { lessonId, version: v1 } }),
    prisma.curriculumLessonVersion.findFirstOrThrow({ where: { lessonId, version: v2 } }),
  ]);
  return {
    from: { version: a.version, title: a.title, changedById: a.changedById, createdAt: a.createdAt },
    to: { version: b.version, title: b.title, changedById: b.changedById, createdAt: b.createdAt },
    changes: {
      title: a.title !== b.title ? { from: a.title, to: b.title } : null,
      contentLength: { from: (a.contentJson ?? "").length, to: (b.contentJson ?? "").length },
      plainTextLength: { from: (a.plainText ?? "").length, to: (b.plainText ?? "").length },
    },
  };
}

// ── Section 8: Version Control ─────────────────────────────────────────

export async function getVersionHistory(lessonId: string) {
  return prisma.curriculumLessonVersion.findMany({
    where: { lessonId },
    orderBy: { version: "desc" },
  });
}

export async function rollbackToVersion(lessonId: string, version: number, userId: string) {
  const versionData = await prisma.curriculumLessonVersion.findFirstOrThrow({
    where: { lessonId, version },
  });
  const current = await prisma.curriculumLesson.findUniqueOrThrow({ where: { id: lessonId } });
  await prisma.curriculumLessonVersion.create({
    data: {
      lessonId, version: current.version, contentJson: current.contentJson,
      plainText: current.plainText, title: current.title, changedById: userId,
      changeNote: `Rollback to v${version}`,
    },
  });
  const updated = await prisma.curriculumLesson.update({
    where: { id: lessonId },
    data: {
      contentJson: versionData.contentJson, plainText: versionData.plainText,
      title: versionData.title, version: current.version + 1,
    },
  });
  await logAudit(userId, "rollback", "lesson", lessonId, { fromVersion: current.version, toVersion: version });
  return updated;
}

// ── Section 9: Publishing ──────────────────────────────────────────────

export async function addToPublishingQueue(data: {
  lessonId: string; scope: string; scheduledAt?: Date; notes?: string; userId: string;
}) {
  const entry = await prisma.publishingQueue.create({
    data: {
      lessonId: data.lessonId, scope: data.scope as any,
      scheduledAt: data.scheduledAt, notes: data.notes,
    },
  });
  await logAudit(data.userId, "queue_for_publish", "lesson", data.lessonId, data);
  return entry;
}

export async function publishLesson(lessonId: string, userId: string) {
  const [lesson] = await Promise.all([
    prisma.curriculumLesson.update({ where: { id: lessonId }, data: { status: "PUBLISHED", publishedAt: new Date() } }),
    prisma.publishingQueue.updateMany({ where: { lessonId, status: "pending" }, data: { status: "published", publishedAt: new Date(), publishedById: userId } }),
  ]);
  await logAudit(userId, "publish", "lesson", lessonId, {});
  return lesson;
}

export async function processPublishingQueue(): Promise<{ published: number }> {
  const now = new Date();
  const due = await prisma.publishingQueue.findMany({
    where: { status: "pending", scheduledAt: { lte: now } },
  });
  let published = 0;
  for (const entry of due) {
    try {
      if (entry.lessonId) {
        await prisma.curriculumLesson.update({ where: { id: entry.lessonId }, data: { status: "PUBLISHED", publishedAt: now } });
      }
      await prisma.publishingQueue.update({ where: { id: entry.id }, data: { status: "published", publishedAt: now } });
      published++;
    } catch {
      await prisma.publishingQueue.update({ where: { id: entry.id }, data: { status: "failed" } });
    }
  }
  return { published };
}

export async function getPublishingQueue(params: { status?: string; page?: number; pageSize?: number }) {
  const where: any = {};
  if (params.status) where.status = params.status;
  const [items, total] = await Promise.all([
    prisma.publishingQueue.findMany({
      where, include: { lesson: { include: { authority: true, subject: true } } },
      orderBy: { scheduledAt: "asc" },
      skip: ((params.page ?? 1) - 1) * (params.pageSize ?? 20),
      take: params.pageSize ?? 20,
    }),
    prisma.publishingQueue.count({ where }),
  ]);
  return { items, total, page: params.page ?? 1, pageSize: params.pageSize ?? 20, totalPages: Math.ceil(total / (params.pageSize ?? 20)) };
}

export async function createPilotProgram(data: { name: string; description?: string; scope: string; targets: string[] }) {
  return prisma.pilotProgram.create({ data: { name: data.name, description: data.description, scope: data.scope, targets: JSON.stringify(data.targets) } });
}

export async function listPilotPrograms() {
  return prisma.pilotProgram.findMany({ orderBy: { createdAt: "desc" } });
}

// ── Analytics Aggregation ───────────────────────────────────────────────

export async function aggregateLessonAnalytics(lessonId: string): Promise<void> {
  const now = new Date();
  const periodStart = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

  const events = await prisma.contentAnalyticsEvent.findMany({
    where: { lessonId, createdAt: { gte: periodStart } },
  });

  const totalViews = events.filter(e => e.eventType === "view").length;
  const uniqueStudents = new Set(events.filter(e => e.studentId).map(e => e.studentId)).size;
  const quizAttempts = events.filter(e => e.eventType === "quiz_attempt");
  const scores = quizAttempts.map(e => { try { const m = JSON.parse(e.metadata || "{}"); return m.score; } catch { return null; } }).filter(Boolean) as number[];
  const avgScore = scores.length > 0 ? scores.reduce((a, b) => a + b, 0) / scores.length : null;
  const quizPerformance = `{ "attempts": ${quizAttempts.length}, "avgScore": ${avgScore ?? "null"} }`;

  await prisma.lessonAnalytics.upsert({
    where: { lessonId_periodStart_periodEnd: { lessonId, periodStart, periodEnd: now } },
    update: {
      totalViews, uniqueStudents,
      averageScore: avgScore,
      quizPerformance,
      videoCompletions: events.filter(e => e.eventType === "video_complete").length,
      audioCompletions: events.filter(e => e.eventType === "audio_complete").length,
      flashcardUsage: events.filter(e => e.eventType === "flashcard_review").length,
      mindMapUsage: events.filter(e => e.eventType === "mindmap_view").length,
      homeworkCompletionRate: null,
    },
    create: {
      lessonId, periodStart, periodEnd: now,
      totalViews, uniqueStudents, averageScore: avgScore,
      quizPerformance, completionRate: null, weakObjectives: "[]",
      dropOffPoints: "[]", averageTimeSpent: null,
    },
  });
}

// ── Section 10: Content Analytics ──────────────────────────────────────

export async function recordAnalyticsEvent(data: {
  lessonId: string; eventType: string; userId?: string; studentId?: string; metadata?: any;
}) {
  return prisma.contentAnalyticsEvent.create({ data });
}

export async function getLessonAnalytics(lessonId: string, periodStart?: Date, periodEnd?: Date) {
  const ps = periodStart ?? new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const pe = periodEnd ?? new Date();
  return prisma.lessonAnalytics.findMany({
    where: { lessonId, periodStart: { gte: ps }, periodEnd: { lte: pe } },
    orderBy: { periodStart: "desc" },
  });
}

export async function getContentAnalyticsSummary(lessonId: string) {
  const events = await prisma.contentAnalyticsEvent.groupBy({
    by: ["eventType"],
    where: { lessonId },
    _count: true,
  });
  const totalViews = events.find(e => e.eventType === "view")?._count ?? 0;
  return { events, totalViews };
}

// ── Section 11: Content Search ─────────────────────────────────────────

export async function searchContent(params: {
  query: string; entityType?: string; locale?: string; status?: string;
  curriculum?: string; page?: number; pageSize?: number;
}) {
  const where: any = {
    OR: [
      { title: { contains: params.query, mode: "insensitive" } },
      { content: { contains: params.query, mode: "insensitive" } },
    ],
  };
  if (params.entityType) where.entityType = params.entityType;
  if (params.locale) where.locale = params.locale;
  if (params.status) where.status = params.status;

  const [items, total] = await Promise.all([
    prisma.contentSearchIndex.findMany({
      where, orderBy: { updatedAt: "desc" },
      skip: ((params.page ?? 1) - 1) * (params.pageSize ?? 20),
      take: params.pageSize ?? 20,
    }),
    prisma.contentSearchIndex.count({ where }),
  ]);
  return { items, total, page: params.page ?? 1, pageSize: params.pageSize ?? 20, totalPages: Math.ceil(total / (params.pageSize ?? 20)) };
}

export async function reindexContent(entityType: string, entityId: string) {
  if (entityType === "lesson") {
    const lesson = await prisma.curriculumLesson.findUnique({
      where: { id: entityId }, include: { authority: true, subject: true },
    });
    if (!lesson) return;
    const existing = await prisma.contentSearchIndex.findFirst({
      where: { entityType: "lesson", entityId },
    });
    const data = {
      entityType: "lesson", entityId: lesson.id, title: lesson.title,
      description: lesson.curriculumCode, content: lesson.plainText ?? lesson.contentJson,
      tags: [], authors: lesson.createdById, curriculum: lesson.authority?.name,
      status: lesson.status, locale: lesson.language,
    };
    if (existing) {
      await prisma.contentSearchIndex.update({ where: { id: existing.id }, data });
    } else {
      await prisma.contentSearchIndex.create({ data });
    }
  }
}

// ── Quality Assurance — Run Checks ─────────────────────────────────────

export async function runQualityChecks(lessonId: string): Promise<{ check: string; passed: boolean; details: string }[]> {
  const lesson = await prisma.curriculumLesson.findUnique({ where: { id: lessonId } });
  if (!lesson) throw new Error("Lesson not found");
  const configs = await prisma.qualityCheckConfig.findMany({ where: { isEnabled: true } });
  const results: { check: string; passed: boolean; details: string }[] = [];

  for (const cfg of configs) {
    let passed = true;
    let details = "OK";
    const text = lesson.plainText ?? lesson.contentJson ?? "";

    switch (cfg.checkType) {
      case "missing_objectives":
        passed = !(!lesson.objectives || lesson.objectives === "[]");
        details = passed ? "Objectives present" : "Missing learning objectives";
        break;
      case "missing_examples":
        passed = text.includes("example") || text.includes("Example") || text.includes("e.g.");
        details = passed ? "Examples found" : "No examples detected";
        break;
      case "reading_level":
        const words = text.split(/\s+/).length;
        const sentences = text.split(/[.!?]+/).length;
        const avgWords = sentences > 0 ? words / sentences : 0;
        passed = avgWords >= 5 && avgWords <= 25;
        details = passed ? `Avg ${avgWords.toFixed(1)} words/sentence` : `Avg ${avgWords.toFixed(1)} words/sentence (target 5-25)`;
        break;
      case "broken_links":
        const linkMatches = text.match(/https?:\/\/[^\s)]+/g) || [];
        passed = linkMatches.length === 0;
        details = passed ? "No links found" : `${linkMatches.length} link(s) detected (manual review needed)`;
        break;
      default:
        passed = true;
        details = `${cfg.name}: manual review recommended`;
    }

    results.push({ check: cfg.name, passed, details });
  }

  return results;
}

// ── Section 9: Quality Assurance ───────────────────────────────────────

export async function getQualityCheckConfigs() {
  return prisma.qualityCheckConfig.findMany({ orderBy: { name: "asc" } });
}

export async function updateQualityCheckConfig(checkId: string, data: { isEnabled?: boolean; threshold?: number; config?: string }) {
  return prisma.qualityCheckConfig.update({ where: { id: checkId }, data });
}

export async function seedQualityChecks() {
  try {
    const existing = await prisma.qualityCheckConfig.count();
    if (existing > 0) return;
  } catch { return; }
  const checks = [
    { name: "Grammar Check", checkType: "grammar", threshold: 0.9 },
    { name: "Spelling Check", checkType: "spelling", threshold: 0.95 },
    { name: "Reading Level", checkType: "reading_level", threshold: 0.8 },
    { name: "Age Suitability", checkType: "age_suitability", threshold: 0.85 },
    { name: "Curriculum Alignment", checkType: "curriculum_alignment", threshold: 0.9 },
    { name: "Citation Quality", checkType: "citation_quality", threshold: 0.8 },
    { name: "Duplicate Detection", checkType: "duplicate_detection", threshold: 0.7 },
    { name: "Bias Detection", checkType: "bias_detection", threshold: 0.9 },
    { name: "Hallucination Detection", checkType: "hallucination_detection", threshold: 0.95 },
    { name: "Accessibility Check", checkType: "accessibility", threshold: 0.8 },
    { name: "Broken Links", checkType: "broken_links", threshold: 1.0 },
    { name: "Missing Objectives", checkType: "missing_objectives", threshold: 1.0 },
    { name: "Missing Examples", checkType: "missing_examples", threshold: 0.8 },
    { name: "Quiz Quality", checkType: "quiz_quality", threshold: 0.85 },
  ];
  await prisma.qualityCheckConfig.createMany({ data: checks });
  logger.info({ count: checks.length }, "quality check configs seeded");
}

// ── AI Improvement Generation ────────────────────────────────────────────

export async function generateImprovements(lessonId: string): Promise<{ count: number }> {
  const lesson = await prisma.curriculumLesson.findUnique({ where: { id: lessonId } });
  if (!lesson) throw new Error("Lesson not found");

  const text = lesson.plainText ?? lesson.contentJson ?? "";
  const suggestions: { category: string; suggestion: string; reason: string; severity: string }[] = [];

  if (!text.includes("example") && !text.includes("Example")) {
    suggestions.push({ category: "examples", suggestion: "Add worked examples to illustrate key concepts", reason: "No examples detected in lesson content", severity: "recommendation" });
  }
  if (!text.includes("exercise") && !text.includes("Exercise") && !text.includes("practice") && !text.includes("Practice")) {
    suggestions.push({ category: "exercises", suggestion: "Add practice exercises for student reinforcement", reason: "No exercises or practice section found", severity: "suggestion" });
  }
  const wordCount = text.split(/\s+/).length;
  if (wordCount < 100) {
    suggestions.push({ category: "explanations", suggestion: "Expand explanations with more detail for better student understanding", reason: `Lesson is only ${wordCount} words — may be too brief`, severity: "recommendation" });
  }
  if (!lesson.objectives || lesson.objectives === "[]") {
    suggestions.push({ category: "assessments", suggestion: "Define clear learning objectives and alignment to assessment", reason: "No learning objectives defined", severity: "required" });
  }
  if (!lesson.keyVocabulary || lesson.keyVocabulary === "[]") {
    suggestions.push({ category: "language", suggestion: "Add key vocabulary list with definitions", reason: "No key vocabulary defined", severity: "suggestion" });
  }

  for (const s of suggestions) {
    await prisma.contentImprovement.create({ data: { lessonId, ...s } });
  }
  return { count: suggestions.length };
}

// ── Section 14: AI Content Improvement ─────────────────────────────────

export async function addImprovementSuggestion(data: {
  lessonId: string; category: string; suggestion: string; reason?: string; severity?: string;
}) {
  return prisma.contentImprovement.create({ data });
}

export async function getImprovementSuggestions(lessonId: string) {
  return prisma.contentImprovement.findMany({
    where: { lessonId, applied: false },
    orderBy: { createdAt: "desc" },
  });
}

export async function applyImprovement(improvementId: string) {
  return prisma.contentImprovement.update({
    where: { id: improvementId },
    data: { applied: true, appliedAt: new Date() },
  });
}

// ── Templates ──────────────────────────────────────────────────────────

export async function createTemplate(data: {
  name: string; description?: string; category?: string; sections: any[];
  subjectId?: string; levelId?: string; isOfficial?: boolean; createdById: string;
}) {
  return prisma.contentTemplate.create({
    data: {
      name: data.name, description: data.description, category: data.category ?? "lesson",
      sections: JSON.stringify(data.sections), subjectId: data.subjectId,
      levelId: data.levelId, isOfficial: data.isOfficial ?? false, createdById: data.createdById,
    },
  });
}

export async function listTemplates(params: { category?: string; page?: number; pageSize?: number }) {
  const where: any = {};
  if (params.category) where.category = params.category;
  const [items, total] = await Promise.all([
    prisma.contentTemplate.findMany({ where, orderBy: { name: "asc" }, skip: ((params.page ?? 1) - 1) * (params.pageSize ?? 20), take: params.pageSize ?? 20 }),
    prisma.contentTemplate.count({ where }),
  ]);
  return { items, total, page: params.page ?? 1, pageSize: params.pageSize ?? 20, totalPages: Math.ceil(total / (params.pageSize ?? 20)) };
}

// ── Notifications ─────────────────────────────────────────────────────

export async function createNotification(userId: string, type: string, title: string, body: string, data?: any) {
  return prisma.notification.create({
    data: { userId, userType: "teacher", type, title, body, data: data ? JSON.stringify(data) : "{}" },
  });
}

export async function getNotifications(userId: string, unreadOnly = false) {
  const where: any = { userId, userType: "teacher" };
  if (unreadOnly) where.read = false;
  return prisma.notification.findMany({ where, orderBy: { createdAt: "desc" }, take: 50 });
}

export async function markNotificationRead(notificationId: string) {
  return prisma.notification.update({ where: { id: notificationId }, data: { read: true } });
}

// ── Accessibility Validation ──────────────────────────────────────────

export async function validateAccessibility(lessonId: string) {
  const lesson = await prisma.curriculumLesson.findUnique({ where: { id: lessonId } });
  if (!lesson) throw new Error("Lesson not found");
  const issues: string[] = [];
  const media = await prisma.mediaAsset.findMany({
    where: { /* no direct lessonId link, check via sections */ },
  });
  const sections = await prisma.lessonSection.findMany({ where: { lessonId } });
  for (const section of sections) {
    if (section.mediaIds && section.mediaIds.length > 0) {
      for (const mid of section.mediaIds) {
        const asset = await prisma.mediaAsset.findUnique({ where: { id: mid } });
        if (asset) {
          if (asset.mediaType === "IMAGE" && !asset.altText) issues.push(`Section "${section.sectionType}": Image "${asset.title}" missing alt text`);
          if ((asset.mediaType === "VIDEO" || asset.mediaType === "AUDIO") && !asset.captions && !asset.transcript) {
            issues.push(`Section "${section.sectionType}": "${asset.title}" missing captions/transcript`);
          }
        }
      }
    }
  }
  if (!lesson.accessibilityFeatures || lesson.accessibilityFeatures === "[]") {
    issues.push("No accessibility features defined for this lesson");
  }
  return { valid: issues.length === 0, issues };
}

// ── Section 17: Content Security (Audit) ───────────────────────────────

export async function logAudit(userId: string, action: string, entityType: string, entityId: string, details?: any) {
  return prisma.contentAuditEvent.create({
    data: { userId, action, entityType, entityId, details: details ? JSON.stringify(details) : "{}" },
  });
}

export async function getAuditTrail(params: {
  entityType?: string; entityId?: string; userId?: string; action?: string;
  page?: number; pageSize?: number;
}) {
  const where: any = {};
  if (params.entityType) where.entityType = params.entityType;
  if (params.entityId) where.entityId = params.entityId;
  if (params.userId) where.userId = params.userId;
  if (params.action) where.action = params.action;
  const [items, total] = await Promise.all([
    prisma.contentAuditEvent.findMany({ where, orderBy: { createdAt: "desc" }, skip: ((params.page ?? 1) - 1) * (params.pageSize ?? 50), take: params.pageSize ?? 50 }),
    prisma.contentAuditEvent.count({ where }),
  ]);
  return { items, total, page: params.page ?? 1, pageSize: params.pageSize ?? 50, totalPages: Math.ceil(total / (params.pageSize ?? 50)) };
}

// ── Section 16: Localization ───────────────────────────────────────────

export async function createTranslation(data: {
  lessonId: string; locale: string; title: string; contentJson: string; translatedBy?: string;
}) {
  return prisma.contentTranslation.upsert({
    where: { lessonId_locale: { lessonId: data.lessonId, locale: data.locale as any } },
    update: { title: data.title, contentJson: data.contentJson, translatedBy: data.translatedBy },
    create: { lessonId: data.lessonId, locale: data.locale as any, title: data.title, contentJson: data.contentJson, translatedBy: data.translatedBy },
  });
}

export async function getTranslations(lessonId: string) {
  return prisma.contentTranslation.findMany({ where: { lessonId } });
}

// ── Section 10: National Content Standards ─────────────────────────────

export async function getContentStandards() {
  return prisma.qualityCheckConfig.findMany({ where: { isEnabled: true }, orderBy: { name: "asc" } });
}

export async function validateLessonStandards(lesson: any) {
  const issues: string[] = [];
  if (!lesson.objectives || lesson.objectives === "[]") issues.push("Missing learning objectives");
  if (!lesson.estimatedDuration) issues.push("Missing estimated duration");
  if (!lesson.difficulty) issues.push("Missing difficulty level");
  if (!lesson.learningOutcomes || lesson.learningOutcomes === "[]") issues.push("Missing learning outcomes");
  if (!lesson.assessmentStrategy) issues.push("Missing assessment strategy");
  if (!lesson.keyVocabulary || lesson.keyVocabulary === "[]") issues.push("Missing key vocabulary");
  return { valid: issues.length === 0, issues };
}
