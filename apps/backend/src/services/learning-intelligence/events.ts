import prisma from "../database.js";
import { LearningEventType } from "@teacher-assistant/shared";

const ALLOWED_EVENT_TYPES = new Set(Object.values(LearningEventType));
const ALLOWED_METADATA_KEYS = new Set([
  "lessonTitle", "subjectName", "topicName", "quizScore", "totalQuestions",
  "correctAnswers", "videoProgress", "transcriptLanguage", "flashcardCount",
  "tutorSessionId", "difficulty", "attemptId", "recommendationId",
  "interventionTaskId", "achievementId", "revisionTaskId", "page",
  "questionId", "questionType", "responseTime",
]);

export interface CreateLearningEventInput {
  householdId?: string;
  curriculumId?: string;
  programmeId?: string;
  levelId?: string;
  subjectId?: string;
  unitId?: string;
  topicId?: string;
  lessonId?: string;
  objectiveId?: string;
  eventType: string;
  activityType?: string;
  timestamp?: string;
  durationSeconds?: number;
  score?: number;
  attemptNumber?: number;
  difficulty?: string;
  source?: string;
  deviceType?: string;
  networkMode?: string;
  idempotencyKey: string;
  metadata?: Record<string, unknown>;
  isOfflineSync?: boolean;
}

export async function recordLearningEvent(data: CreateLearningEventInput & { studentId: string }) {
  if (!ALLOWED_EVENT_TYPES.has(data.eventType as LearningEventType)) {
    throw new Error(`Unsupported event type: ${data.eventType}`);
  }

  if (data.idempotencyKey) {
    const existing = await prisma.learningEvent.findUnique({
      where: { idempotencyKey: data.idempotencyKey },
    });
    if (existing) return existing;
  }

  if (data.metadata) {
    const unknownKeys = Object.keys(data.metadata).filter(k => !ALLOWED_METADATA_KEYS.has(k));
    if (unknownKeys.length > 0) {
      throw new Error(`Unsupported metadata fields: ${unknownKeys.join(", ")}`);
    }
  }

  return prisma.learningEvent.create({
    data: {
      studentId: data.studentId,
      householdId: data.householdId,
      curriculumId: data.curriculumId,
      programmeId: data.programmeId,
      levelId: data.levelId,
      subjectId: data.subjectId,
      unitId: data.unitId,
      topicId: data.topicId,
      lessonId: data.lessonId,
      objectiveId: data.objectiveId,
      eventType: data.eventType,
      activityType: data.activityType,
      timestamp: data.timestamp ? new Date(data.timestamp) : undefined,
      durationSeconds: data.durationSeconds,
      score: data.score,
      attemptNumber: data.attemptNumber,
      difficulty: data.difficulty,
      source: data.source,
      deviceType: data.deviceType,
      networkMode: data.networkMode,
      idempotencyKey: data.idempotencyKey,
      metadata: data.metadata as any,
      isOfflineSync: data.isOfflineSync ?? false,
      isValidated: true,
    },
  });
}

export async function getLearningEvents(
  studentId: string,
  filters?: {
    eventType?: string;
    activityType?: string;
    source?: string;
    from?: string;
    to?: string;
    limit?: number;
    offset?: number;
  },
) {
  const where: any = { studentId };
  if (filters?.eventType) where.eventType = filters.eventType;
  if (filters?.activityType) where.activityType = filters.activityType;
  if (filters?.source) where.source = filters.source;
  if (filters?.from || filters?.to) {
    where.timestamp = {};
    if (filters.from) where.timestamp.gte = new Date(filters.from);
    if (filters.to) where.timestamp.lte = new Date(filters.to);
  }

  const limit = filters?.limit ?? 50;
  const offset = filters?.offset ?? 0;

  const [items, total] = await Promise.all([
    prisma.learningEvent.findMany({
      where,
      orderBy: { timestamp: "desc" },
      take: limit,
      skip: offset,
    }),
    prisma.learningEvent.count({ where }),
  ]);

  return { items, total, limit, offset };
}

export async function getEventStats(studentId: string, from: Date, to: Date) {
  const events = await prisma.learningEvent.findMany({
    where: {
      studentId,
      timestamp: { gte: from, lte: to },
    },
    select: { eventType: true },
  });

  const counts: Record<string, number> = {};
  for (const e of events) {
    counts[e.eventType] = (counts[e.eventType] ?? 0) + 1;
  }
  return counts;
}
