import prisma from "../database.js";
import { logger } from "../observability.js";

export async function generateStudentInsight(studentId: string) {
  const now = new Date();
  const periodStart = new Date(now);
  periodStart.setDate(periodStart.getDate() - 7);
  const periodEnd = now;

  const [
    events,
    snapshots,
    recommendations,
    interventionTasks,
    learnerProfile,
    streaks,
    achievements,
    riskSignals,
  ] = await Promise.all([
    prisma.learningEvent.findMany({
      where: { studentId, timestamp: { gte: periodStart, lte: periodEnd } },
    }),
    prisma.masterySnapshot.findMany({ where: { studentId } }),
    prisma.explainableRecommendation.findMany({
      where: { studentId, status: { in: ["ACCEPTED", "COMPLETED"] } },
    }),
    prisma.interventionTask.findMany({
      where: {
        plan: { studentId },
        status: { notIn: ["COMPLETED", "SKIPPED"] },
      },
    }),
    prisma.learnerProfile.findUnique({ where: { studentId } }),
    prisma.streak.findMany({ where: { studentId, isActive: true } }),
    prisma.studentAchievement.findMany({
      where: { studentId },
      include: { achievement: true, badge: true },
      orderBy: { earnedAt: "desc" },
      take: 10,
    }),
    prisma.educationalRiskSignal.findMany({
      where: { studentId, isResolved: false },
    }),
  ]);

  const weeklyProgress = {
    eventsCount: events.length,
    totalTimeSpent: events.reduce((sum, e) => sum + (e.durationSeconds ?? 0), 0),
    subjectsStudied: Array.from(new Set(events.filter((e) => e.subjectId).map((e) => e.subjectId))).length,
    eventBreakdown: events.reduce<Record<string, number>>((acc, e) => {
      acc[e.eventType] = (acc[e.eventType] ?? 0) + 1;
      return acc;
    }, {}),
  };

  const previousSnapshots = await prisma.masterySnapshot.findMany({
    where: { studentId },
    orderBy: { calculatedAt: "desc" },
    distinct: ["objectiveId"],
  });

  const improvedTopics = previousSnapshots
    .filter((s) => {
      const prev = snapshots.find((p) => p.objectiveId === s.objectiveId && p.id !== s.id);
      return prev && (s.masteryScore ?? 0) > (prev.masteryScore ?? 0);
    })
    .slice(0, 10);

  const currentStrengths = previousSnapshots
    .filter((s) => s.currentState === "MASTERED")
    .sort((a, b) => (b.masteryScore ?? 0) - (a.masteryScore ?? 0))
    .slice(0, 5);

  const priorityAreas = previousSnapshots
    .filter((s) => ["AT_RISK_OF_DECAY", "NEEDS_RETEACHING", "DEVELOPING"].includes(s.currentState))
    .sort((a, b) => (a.masteryScore ?? 0) - (b.masteryScore ?? 0))
    .slice(0, 3);

  const masteryProgress = previousSnapshots.map((s) => ({
    objectiveId: s.objectiveId,
    state: s.currentState,
    score: s.masteryScore,
  }));

  const revisionDue = previousSnapshots.filter(
    (s) => s.nextReviewAt && s.nextReviewAt <= now
  ).length;

  const studyConsistency =
    streaks.length > 0
      ? Math.min(1, streaks.reduce((max, s) => Math.max(max, s.count), 0) / 30)
      : 0;

  const nextBestAction = (() => {
    const highPriority = recommendations.find(
      (r) => r.status === "GENERATED" && r.priority === "HIGH"
    );
    if (highPriority) {
      return {
        type: highPriority.recommendationType,
        title: highPriority.title,
        description: highPriority.description,
        id: highPriority.id,
      };
    }
    const mediumPriority = recommendations.find(
      (r) => r.status === "GENERATED" && r.priority === "MEDIUM"
    );
    if (mediumPriority) {
      return {
        type: mediumPriority.recommendationType,
        title: mediumPriority.title,
        description: mediumPriority.description,
        id: mediumPriority.id,
      };
    }
    if (riskSignals.length > 0) {
      return {
        type: "risk_attention",
        title: `${riskSignals[0].type.replace(/_/g, " ")} risk detected`,
        description: riskSignals[0].recommendedAction,
        riskId: riskSignals[0].id,
      };
    }
    return { type: "continue_learning", title: "Keep up the good work", description: "Continue with your current learning path" };
  })();

  const insight = await prisma.learningInsightSnapshot.create({
    data: {
      studentId,
      snapshotDate: now,
      periodStart,
      periodEnd,
      weeklyProgress: weeklyProgress as any,
      improvedTopics: improvedTopics as any,
      currentStrengths: currentStrengths as any,
      priorityAreas: priorityAreas as any,
      masteryProgress: masteryProgress as any,
      revisionDue,
      acceptedRecommendations: recommendations.length,
      interventionTasks: interventionTasks.length,
      studyConsistency,
      achievements: achievements as any,
      nextBestAction: nextBestAction as any,
    },
  });

  logger.info({ studentId, insightId: insight.id }, "Generated student learning insight");
  return insight;
}

export async function getLatestInsight(studentId: string) {
  return prisma.learningInsightSnapshot.findFirst({
    where: { studentId },
    orderBy: { snapshotDate: "desc" },
  });
}

export async function getInsightHistory(studentId: string, limit = 10) {
  return prisma.learningInsightSnapshot.findMany({
    where: { studentId },
    orderBy: { snapshotDate: "desc" },
    take: limit,
  });
}
