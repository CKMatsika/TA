import prisma from "./database.js";
import { defaultRegistry } from "./ai/index.js";

export async function createRevisionPlan(params: {
  studentId: string;
  subjects: string[];
  availableMinutesPerDay: number;
  weakTopics?: string[];
  upcomingAssessments?: { subject: string; date: string }[];
  preferredSessionLength?: number;
  startDate?: Date;
  endDate?: Date;
}) {
  const plan = await prisma.revisionPlan.create({
    data: {
      studentId: params.studentId,
      title: "AI-Generated Revision Plan",
      type: "ai_generated",
      dailyGoalMinutes: Math.min(params.availableMinutesPerDay, 180),
      startDate: params.startDate ?? new Date(),
      endDate: params.endDate,
    },
  });

  const prompt = `Create a revision plan for a Zimbabwean student.
Available study time per day: ${params.availableMinutesPerDay} minutes.
Subjects: ${params.subjects.join(", ")}
${params.weakTopics?.length ? `Weak topics to prioritise: ${params.weakTopics.join(", ")}` : ""}
${params.upcomingAssessments?.length ? `Upcoming assessments: ${JSON.stringify(params.upcomingAssessments)}` : ""}
Preferred session length: ${params.preferredSessionLength ?? 30} minutes.

Generate a ${params.endDate ? "multi-day" : "7-day"} plan.

Return valid JSON: { "days": [{ "date": string, "items": [{ "type": "lesson_review"|"flashcard"|"practice_quiz"|"reading"|"revision_notes"|"break", "subjectId": string|null, "title": string, "description": string|null, "durationMinutes": number, "priority": number }], "totalMinutes": number }] }`;

  const result = await defaultRegistry.chat(
    [
      { role: "system", content: "You are a revision planning assistant for Zimbabwean students. Output ONLY valid JSON." },
      { role: "user", content: prompt },
    ],
    { jsonMode: true, temperature: 0.3, maxTokens: 4096, feature: "revision", studentId: params.studentId }
  );

  const parsed = JSON.parse(result.content);
  const days = parsed.days ?? [];

  for (const day of days) {
    for (const item of day.items ?? []) {
      await prisma.revisionPlanItem.create({
        data: {
          planId: plan.id,
          date: new Date(day.date),
          subjectId: item.subjectId,
          itemType: item.type ?? "reading",
          title: item.title ?? "Revision session",
          description: item.description,
          durationMinutes: item.durationMinutes ?? 30,
          priority: item.priority ?? 0,
        },
      });
    }
  }

  return prisma.revisionPlan.findUnique({
    where: { id: plan.id },
    include: { items: { orderBy: [{ date: "asc" }, { priority: "desc" }] } },
  });
}

export async function getRevisionPlan(planId: string) {
  return prisma.revisionPlan.findUnique({
    where: { id: planId },
    include: { items: { orderBy: [{ date: "asc" }, { priority: "desc" }] } },
  });
}

export async function getActiveRevisionPlans(studentId: string) {
  return prisma.revisionPlan.findMany({
    where: { studentId, isActive: true },
    include: { items: { orderBy: { date: "asc" }, take: 50 } },
    orderBy: { createdAt: "desc" },
    take: 5,
  });
}

export async function completeRevisionItem(itemId: string) {
  return prisma.revisionPlanItem.update({
    where: { id: itemId },
    data: { isCompleted: true, completedAt: new Date() },
  });
}

export async function assessExamReadiness(studentId: string, subjectId: string) {
  const mastery = await prisma.subjectMastery.findUnique({
    where: { studentId_subjectId: { studentId, subjectId } },
  });

  const topicMastery = await prisma.topicMastery.findMany({
    where: { studentId },
  });

  const objectiveMastery = await prisma.objectiveMastery.findMany({
    where: { studentId },
  });

  const syllabusCount = await prisma.syllabus.count({
    where: { subjectId },
  });

  const objectivesCount = objectiveMastery.length;
  const masteredObjectives = objectiveMastery.filter((o) => o.masteryLevel >= 70).length;
  const weakTopics = topicMastery.filter((t) => (t.averageScore ?? 0) < 60).length;

  const topicMasteryCoverage = topicMastery.length > 0
    ? topicMastery.reduce((s, t) => s + (t.averageScore ?? 0), 0) / topicMastery.length
    : 0;

  const objectiveCoverage = objectivesCount > 0 ? (masteredObjectives / objectivesCount) * 100 : 0;

  const practiceAttempts = await prisma.practiceAttempt.count({
    where: { studentId },
  });

  const recentScores = await prisma.practiceAttempt.findMany({
    where: { studentId },
    orderBy: { createdAt: "desc" },
    take: 10,
  });
  const recentCorrect = recentScores.filter((a) => a.isCorrect).length;
  const practiceConsistency = recentScores.length > 0 ? (recentCorrect / recentScores.length) * 100 : 0;

  let readiness: string;
  const reasons: string[] = [];

  if (objectivesCount === 0 || topicMastery.length === 0) {
    readiness = "NOT_ENOUGH_DATA";
    reasons.push("Not enough assessment data available yet. Complete more lessons and quizzes.");
  } else if (topicMasteryCoverage >= 80 && objectiveCoverage >= 80 && practiceConsistency >= 75) {
    readiness = "STRONG";
    reasons.push("Strong mastery across topics and objectives. Continue with revision and exam practice.");
  } else if (topicMasteryCoverage >= 65 && objectiveCoverage >= 60 && practiceConsistency >= 60) {
    readiness = "ON_TRACK";
    reasons.push("Good progress. Focus on remaining weak areas and increase practice consistency.");
  } else if (topicMasteryCoverage >= 45 || practiceConsistency >= 40) {
    readiness = "DEVELOPING";
    reasons.push("Making progress but needs more practice. Prioritise weak topics.");
  } else if (weakTopics > 3 || practiceConsistency < 30) {
    readiness = "REVISION_REQUIRED";
    reasons.push("Significant gaps identified. Create a focused revision plan for weak areas.");
  } else {
    readiness = "STARTING";
    reasons.push("Just started. Build a consistent study routine and focus on understanding core concepts.");
  }

  const snapshot = await prisma.examReadinessSnapshot.create({
    data: {
      studentId,
      subjectId,
      readiness,
      topicMasteryCoverage: Math.round(topicMasteryCoverage * 100) / 100,
      advancedQuizScore: mastery?.averageMasteryScore ?? undefined,
      practiceConsistency: Math.round(practiceConsistency * 100) / 100,
      weakTopicCount: weakTopics,
      objectiveCoverage: Math.round(objectiveCoverage * 100) / 100,
      uncompletedSyllabusCount: Math.max(0, syllabusCount - topicMastery.length),
      supportingReasons: JSON.stringify(reasons),
    },
  });

  return {
    ...snapshot,
    supportingReasons: reasons,
    topicMasteryCoverage: Math.round(topicMasteryCoverage),
    objectiveCoverage: Math.round(objectiveCoverage),
    weakTopics,
    totalTopics: topicMastery.length,
    masteredObjectives,
    totalObjectives: objectivesCount,
  };
}

export async function getExamReadinessHistory(studentId: string, subjectId?: string) {
  const where: Record<string, unknown> = { studentId };
  if (subjectId) where.subjectId = subjectId;

  return prisma.examReadinessSnapshot.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: 20,
  });
}
