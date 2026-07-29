import prisma from "../database.js";
import { logger } from "../observability.js";

const MIN_COHORT_THRESHOLD = 5;

export async function getSpecialistInsights(specialistId: string) {
  const user = await prisma.teacher.findUnique({
    where: { id: specialistId },
    include: { subjectSpecialistAssignments: true },
  });

  if (!user) throw new Error("Specialist not found");
  const assignments = user.subjectSpecialistAssignments;
  if (assignments.length === 0) throw new Error("No subject assignments found");

  const subjectResults = await Promise.all(
    assignments.map(async (assignment) => {
      if (!assignment.subjectId) return null;
      return getSubjectInsightsInternal(assignment.subjectId, assignment);
    })
  );

  return subjectResults.filter(Boolean);
}

async function getSubjectInsightsInternal(subjectId: string, _assignment?: any) {
  const enrollments = await prisma.studentSubjectEnrolment.findMany({
    where: { subjectId, isActive: true },
    select: { studentId: true },
  });

  const studentIds = enrollments.map((e) => e.studentId);
  const cohortSize = studentIds.length;

  if (cohortSize < MIN_COHORT_THRESHOLD) {
    return {
      subjectId,
      cohortSize,
      status: "INSUFFICIENT_DATA",
      message: `Cohort size (${cohortSize}) is below minimum threshold (${MIN_COHORT_THRESHOLD})`,
    };
  }

  const [masterySnapshots, learningEvents, quizAttempts] = await Promise.all([
    prisma.masterySnapshot.findMany({
      where: { studentId: { in: studentIds } },
    }),
    prisma.learningEvent.findMany({
      where: { studentId: { in: studentIds }, subjectId },
    }),
    prisma.quizAttempt.findMany({
      where: { studentProfileId: { in: studentIds } },
      include: { quiz: true },
    }),
  ]);

  const masteryRates = masterySnapshots.reduce<Record<string, { total: number; mastered: number }>>(
    (acc, s) => {
      if (!acc[s.objectiveId]) acc[s.objectiveId] = { total: 0, mastered: 0 };
      acc[s.objectiveId].total++;
      if (s.currentState === "MASTERED") acc[s.objectiveId].mastered++;
      return acc;
    },
    {}
  );

  const lowestMasteryObjectives = Object.entries(masteryRates)
    .map(([objectiveId, data]) => ({
      objectiveId,
      masteryRate: data.total > 0 ? data.mastered / data.total : 0,
      totalStudents: data.total,
    }))
    .sort((a, b) => a.masteryRate - b.masteryRate)
    .slice(0, 10);

  const eventsByType = learningEvents.reduce<Record<string, number>>((acc, e) => {
    acc[e.eventType] = (acc[e.eventType] ?? 0) + 1;
    return acc;
  }, {});

  const lessonAbandonment = (() => {
    const abandoned = learningEvents.filter((e) => e.eventType === "LESSON_ABANDONED");
    const lessonStarts = learningEvents.filter((e) => e.eventType === "LESSON_STARTED");
    if (lessonStarts.length === 0) return 0;
    return abandoned.length / lessonStarts.length;
  })();

  const questionFailureRates = quizAttempts
    .filter((qa) => qa.score != null && qa.quiz?.totalMarks && qa.quiz.totalMarks > 0)
    .map((qa) => ({
      quizId: qa.quizId,
      score: qa.score,
      percentage: (qa.score! / qa.quiz.totalMarks!) * 100,
    }))
    .filter((q) => q.percentage < 40);

  const hintRate = learningEvents.filter((e) => e.eventType === "HINT_USED").length;
  const totalInteractions = learningEvents.length || 1;

  const possibleContentProblems = [];
  if (lessonAbandonment > 0.3) {
    possibleContentProblems.push("High lesson abandonment rate (>30%) — content may be too difficult or unengaging");
  }
  if (hintRate / totalInteractions > 0.4) {
    possibleContentProblems.push("High hint usage rate (>40%) — students may lack prerequisite knowledge");
  }
  if (questionFailureRates.length > cohortSize * 0.3) {
    possibleContentProblems.push("Unusual failure rates on quiz questions — may indicate content errors or gaps");
  }

  return {
    subjectId,
    cohortSize,
    status: "SUFFICIENT_DATA",
    mastery: {
      objectiveCount: Object.keys(masteryRates).length,
      lowestMasteryObjectives,
      overallMasteryRate:
        Object.values(masteryRates).length > 0
          ? Object.values(masteryRates).reduce((sum, d) => sum + d.mastered, 0) /
            Object.values(masteryRates).reduce((sum, d) => sum + d.total, 0)
          : 0,
    },
    engagement: {
      totalEvents: learningEvents.length,
      eventsByType,
      lessonAbandonmentRate: Math.round(lessonAbandonment * 10000) / 100,
      hintUsageRate: Math.round((hintRate / totalInteractions) * 10000) / 100,
    },
    assessment: {
      totalQuizAttempts: quizAttempts.length,
      unusualFailureCount: questionFailureRates.length,
    },
    contentProblems: possibleContentProblems,
  };
}

export async function getSubjectInsights(subjectId: string) {
  return getSubjectInsightsInternal(subjectId);
}

export async function getObjectiveInsights(objectiveId: string) {
  const snapshots = await prisma.masterySnapshot.findMany({
    where: { objectiveId },
  });

  if (snapshots.length < MIN_COHORT_THRESHOLD) {
    return {
      objectiveId,
      cohortSize: snapshots.length,
      status: "INSUFFICIENT_DATA",
      message: `Student count (${snapshots.length}) is below minimum threshold (${MIN_COHORT_THRESHOLD})`,
    };
  }

  const stateDistribution = snapshots.reduce<Record<string, number>>((acc, s) => {
    acc[s.currentState] = (acc[s.currentState] ?? 0) + 1;
    return acc;
  }, {});

  const avgScore =
    snapshots.reduce((sum, s) => sum + (s.masteryScore ?? 0), 0) / snapshots.length;
  const avgConfidence =
    snapshots.reduce((sum, s) => sum + (s.confidenceScore ?? 0), 0) / snapshots.length;

  return {
    objectiveId,
    cohortSize: snapshots.length,
    status: "SUFFICIENT_DATA",
    stateDistribution,
    averageMasteryScore: Math.round(avgScore * 100) / 100,
    averageConfidence: Math.round(avgConfidence * 100) / 100,
    totalEvidence: snapshots.reduce((sum, s) => sum + s.evidenceCount, 0),
    masteredCount: snapshots.filter((s) => s.currentState === "MASTERED").length,
    atRiskCount: snapshots.filter((s) => s.currentState === "AT_RISK_OF_DECAY").length,
    needsReteachingCount: snapshots.filter((s) => s.currentState === "NEEDS_RETEACHING").length,
  };
}
