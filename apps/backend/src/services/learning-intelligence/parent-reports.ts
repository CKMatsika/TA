import prisma from "../database.js";
import { logger } from "../observability.js";

export async function generateParentReport(
  householdId: string,
  studentId: string,
  reportType: string,
  periodStart: Date,
  periodEnd: Date
) {
  const [student, events, snapshots, recommendations, interventions, streaks, achievements, progress] =
    await Promise.all([
      prisma.studentProfile.findUnique({
        where: { id: studentId },
        include: {
          academicProfile: { include: { level: true, curriculum: true, school: true } },
          enrolledSubjects: { include: { subject: true } },
          learnerProfile: true,
        },
      }),
      prisma.learningEvent.findMany({
        where: { studentId, timestamp: { gte: periodStart, lte: periodEnd } },
        orderBy: { timestamp: "desc" },
      }),
      prisma.masterySnapshot.findMany({ where: { studentId } }),
      prisma.explainableRecommendation.findMany({
        where: { studentId },
        orderBy: { priority: "desc" },
      }),
      prisma.interventionPlan.findMany({
        where: { studentId },
        include: { tasks: true },
        orderBy: { createdAt: "desc" },
      }),
      prisma.streak.findMany({ where: { studentId, isActive: true } }),
      prisma.studentAchievement.findMany({
        where: { studentId },
        include: { achievement: true, badge: true },
        orderBy: { earnedAt: "desc" },
      }),
      prisma.lessonProgression.findMany({ where: { studentId } }),
    ]);

  if (!student) throw new Error("Student not found");

  const masteredObjectives = snapshots
    .filter((s) => s.currentState === "MASTERED")
    .sort((a, b) => (b.masteryScore ?? 0) - (a.masteryScore ?? 0))
    .slice(0, 5);

  const weakTopics = snapshots
    .filter((s) => ["AT_RISK_OF_DECAY", "NEEDS_RETEACHING", "DEVELOPING"].includes(s.currentState))
    .sort((a, b) => (a.masteryScore ?? 0) - (b.masteryScore ?? 0))
    .slice(0, 5);

  const totalTimeSpent = events.reduce((sum, e) => sum + (e.durationSeconds ?? 0), 0);
  const eventsBySubject = events.reduce<Record<string, number>>((acc, e) => {
    if (e.subjectId) acc[e.subjectId] = (acc[e.subjectId] ?? 0) + 1;
    return acc;
  }, {});

  const totalLessons = progress.length;
  const completedLessons = progress.filter((p) => p.completedAt).length;
  const completionRate = totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;

  const strengths = masteredObjectives.map((s) => ({
    objectiveId: s.objectiveId,
    score: s.masteryScore,
    lastDemonstrated: s.lastDemonstratedAt,
  }));

  const supportPriorities = weakTopics.map((s) => ({
    objectiveId: s.objectiveId,
    state: s.currentState,
    score: s.masteryScore,
    evidenceCount: s.evidenceCount,
  }));

  const activeInterventions = interventions.filter((i) =>
    ["PROPOSED", "ACTIVE", "AWAITING_PARENT_APPROVAL"].includes(i.status)
  );

  const parentActions: string[] = [];
  if (activeInterventions.length > 0) {
    const plan = activeInterventions[0];
    parentActions.push(
      `Review the ${plan.planType.replace(/_/g, " ").toLowerCase()} intervention plan for ${plan.objective}`
    );
  }
  if (weakTopics.length > 0) {
    const topic = weakTopics[0];
    parentActions.push(
      `Ask your child to explain concepts related to the topic they are working on this week`
    );
  }
  if (streaks.length > 0 && streaks[0].count >= 5) {
    parentActions.push(
      `Praise your child for maintaining a ${streaks[0].count}-day learning streak!`
    );
  } else {
    parentActions.push(
      `Encourage your child to study for at least 15 minutes daily to build a consistent habit`
    );
  }
  if (achievements.length > 0) {
    parentActions.push(
      `Celebrate the achievement "${achievements[0].achievement.name}" with your child`
    );
  }
  if (completionRate < 60) {
    parentActions.push(
      `Help your child create a weekly study schedule to improve lesson completion`
    );
  }

  const content = {
    studentName: `${student.firstName} ${student.lastName}`,
    level: student.academicProfile?.level?.name ?? null,
    curriculum: student.academicProfile?.curriculum?.name ?? null,
    school: student.academicProfile?.school?.officialName ?? null,
    subjects: student.enrolledSubjects.map((e) => ({
      id: e.subject.id,
      name: e.subject.name,
    })),
    periodSummary: {
      totalEvents: events.length,
      totalTimeSpentMinutes: Math.round(totalTimeSpent / 60),
      eventsBySubject,
      lessonsCompleted: completedLessons,
      totalLessons,
      completionRate,
      streakDays: streaks.length > 0 ? Math.max(...streaks.map((s) => s.count)) : 0,
    },
    activeInterventions: activeInterventions.map((i) => ({
      id: i.id,
      planType: i.planType,
      objective: i.objective,
      status: i.status,
      taskCount: i.tasks.length,
    })),
    recentAchievements: achievements.slice(0, 5).map((a) => ({
      name: a.achievement.name,
      description: a.achievement.description,
      badge: a.badge?.name ?? null,
      earnedAt: a.earnedAt,
    })),
    recommendations: recommendations
      .filter((r) => r.status === "GENERATED")
      .slice(0, 5)
      .map((r) => ({
        type: r.recommendationType,
        title: r.title,
        description: r.description,
        priority: r.priority,
      })),
  };

  const report = await prisma.parentLearningReport.create({
    data: {
      householdId,
      studentId,
      reportType,
      periodStart,
      periodEnd,
      content: content as any,
      summary: `${student.firstName} completed ${completedLessons}/${totalLessons} lessons (${completionRate}%) with ${strengths.length} mastered objectives in this period.`,
      strengths: strengths as any,
      supportPriorities: supportPriorities as any,
      parentActions: parentActions as any,
    },
  });

  logger.info(
    { householdId, studentId, reportId: report.id, reportType },
    "Generated parent learning report"
  );
  return report;
}

export async function getParentReports(householdId: string, studentId: string) {
  return prisma.parentLearningReport.findMany({
    where: { householdId, studentId },
    orderBy: { generatedAt: "desc" },
  });
}

export async function getParentReport(id: string) {
  const report = await prisma.parentLearningReport.findUnique({ where: { id } });
  if (!report) throw new Error("Parent report not found");
  return report;
}

export async function regenerateReport(id: string) {
  const existing = await prisma.parentLearningReport.findUnique({ where: { id } });
  if (!existing) throw new Error("Parent report not found");
  return generateParentReport(
    existing.householdId,
    existing.studentId,
    existing.reportType,
    existing.periodStart,
    existing.periodEnd
  );
}
