import prisma from "../database.js";
import { logger } from "../observability.js";

interface AdminFilters {
  curriculum?: string;
  programme?: string;
  level?: string;
  subject?: string;
  province?: string;
  city?: string;
  school?: string;
  from?: string;
  to?: string;
}

async function upsertCohortMetric(
  dimension: string,
  dimensionValue: string,
  periodStart: Date,
  periodEnd: Date,
  metricType: string,
  metricValue: number,
  sampleSize: number,
  isSuppressed: boolean
) {
  const existing = await prisma.cohortMetric.findFirst({
    where: { dimension, dimensionValue, periodStart, periodEnd, metricType },
  });

  if (existing) {
    return prisma.cohortMetric.update({
      where: { id: existing.id },
      data: { metricValue, sampleSize, isSuppressed, calculatedAt: new Date() },
    });
  }

  return prisma.cohortMetric.create({
    data: { dimension, dimensionValue, periodStart, periodEnd, metricType, metricValue, sampleSize, isSuppressed },
  });
}

export async function computeAdminMetrics(filters: AdminFilters) {
  const periodStart = filters.from ? new Date(filters.from) : new Date(Date.now() - 30 * 86400000);
  const periodEnd = filters.to ? new Date(filters.to) : new Date();

  const studentFilter: any = {};
  if (filters.school) {
    studentFilter.academicProfile = { schoolId: filters.school };
  }
  if (filters.level) {
    if (!studentFilter.academicProfile) studentFilter.academicProfile = {};
    studentFilter.academicProfile.level = { code: filters.level };
  }
  if (filters.province) {
    if (!studentFilter.academicProfile) studentFilter.academicProfile = {};
    studentFilter.academicProfile.province = { id: filters.province };
  }

  const activeStudents = await prisma.studentProfile.findMany({
    where: studentFilter,
    select: { id: true },
  });
  const studentIds = activeStudents.map((s) => s.id);
  const activeLearners = studentIds.length;

  const [events, snapshots, recommendations, interventions] = await Promise.all([
    prisma.learningEvent.findMany({
      where: {
        studentId: { in: studentIds },
        timestamp: { gte: periodStart, lte: periodEnd },
      },
    }),
    prisma.masterySnapshot.findMany({
      where: { studentId: { in: studentIds } },
    }),
    prisma.explainableRecommendation.findMany({
      where: { studentId: { in: studentIds } },
    }),
    prisma.interventionPlan.findMany({
      where: { studentId: { in: studentIds } },
    }),
  ]);

  const retainedLearners = new Set(events.map((e) => e.studentId)).size;

  const totalDuration = events.reduce((sum, e) => sum + (e.durationSeconds ?? 0), 0);
  const avgStudyDuration = activeLearners > 0 ? totalDuration / activeLearners : 0;

  const lessonEvents = events.filter((e) =>
    ["LESSON_COMPLETED", "LESSON_STARTED", "QUIZ_PASSED"].includes(e.eventType)
  );
  const completionEvents = events.filter((e) => e.eventType === "LESSON_COMPLETED");
  const lessonCompletionRate =
    lessonEvents.length > 0 ? completionEvents.length / lessonEvents.length : 0;

  const stateDistribution = snapshots.reduce<Record<string, number>>((acc, s) => {
    acc[s.currentState] = (acc[s.currentState] ?? 0) + 1;
    return acc;
  }, {});

  const totalSnapshots = snapshots.length;
  const masteryDistribution = {
    mastered: (stateDistribution.MASTERED ?? 0) / (totalSnapshots || 1),
    developing: (stateDistribution.DEVELOPING ?? 0) / (totalSnapshots || 1),
    atRisk: (stateDistribution.AT_RISK_OF_DECAY ?? 0) / (totalSnapshots || 1),
    needsReteaching: (stateDistribution.NEEDS_RETEACHING ?? 0) / (totalSnapshots || 1),
    notStarted: (stateDistribution.NOT_STARTED ?? 0) / (totalSnapshots || 1),
  };

  const acceptedRecommendations = recommendations.filter(
    (r) => r.status === "ACCEPTED" || r.status === "COMPLETED"
  ).length;
  const recommendationAcceptanceRate =
    recommendations.length > 0 ? acceptedRecommendations / recommendations.length : 0;

  const completedInterventions = interventions.filter(
    (i) => i.status === "COMPLETED"
  ).length;
  const interventionCompletionRate =
    interventions.length > 0 ? completedInterventions / interventions.length : 0;

  const dimension = filters.subject ? "subject" : filters.level ? "level" : filters.province ? "province" : "curriculum";
  const dimensionValue = filters.subject ?? filters.level ?? filters.province ?? filters.curriculum ?? "all";

  const metricDefs = [
    { key: "active_learners", value: activeLearners },
    { key: "retained_learners", value: retainedLearners },
    { key: "retention_rate", value: activeLearners > 0 ? retainedLearners / activeLearners : 0 },
    { key: "avg_study_duration_seconds", value: avgStudyDuration },
    { key: "lesson_completion_rate", value: lessonCompletionRate },
    { key: "recommendation_acceptance_rate", value: recommendationAcceptanceRate },
    { key: "intervention_completion_rate", value: interventionCompletionRate },
    { key: "mastery_rate", value: masteryDistribution.mastered },
    { key: "developing_rate", value: masteryDistribution.developing },
    { key: "at_risk_rate", value: masteryDistribution.atRisk },
    { key: "needs_reteaching_rate", value: masteryDistribution.needsReteaching },
  ];

  const records = [];
  for (const metric of metricDefs) {
    const metricValue = Math.round(metric.value * 10000) / 10000;
    const suppressed = activeLearners < 5;
    await upsertCohortMetric(dimension, dimensionValue, periodStart, periodEnd, metric.key, suppressed ? 0 : metricValue, activeLearners, suppressed);
    records.push({ dimension, dimensionValue, metricType: metric.key, metricValue: suppressed ? 0 : metricValue, sampleSize: activeLearners, isSuppressed: suppressed });
  }

  logger.info({ dimension, dimensionValue, metricsCount: records.length }, "Computed admin cohort metrics");
  return records;
}

export async function getCohortMetrics(
  dimension: string,
  dimensionValue: string,
  metricType?: string,
  from?: Date,
  to?: Date
) {
  const where: any = { dimension, dimensionValue };
  if (metricType) where.metricType = metricType;
  if (from || to) {
    where.periodStart = {};
    if (from) where.periodStart.gte = from;
    if (to) where.periodStart.lte = to;
  }
  return prisma.cohortMetric.findMany({
    where,
    orderBy: [{ periodStart: "asc" }, { metricType: "asc" }],
  });
}

export async function computeCohortAggregation(dimension: string, periodStart: Date, periodEnd: Date) {
  const allStudents = await prisma.studentProfile.findMany({
    include: {
      academicProfile: true,
      enrolledSubjects: true,
    },
  });

  const groups = new Map<string, string[]>();
  for (const student of allStudents) {
    if (dimension === "subject") {
      for (const enrolment of student.enrolledSubjects) {
        if (!groups.has(enrolment.subjectId)) groups.set(enrolment.subjectId, []);
        groups.get(enrolment.subjectId)!.push(student.id);
      }
      continue;
    }
    const profile = student.academicProfile;
    let value: string | undefined;
    if (dimension === "curriculum") value = profile?.curriculumId ?? undefined;
    else if (dimension === "programme") value = profile?.programmeId ?? undefined;
    else if (dimension === "level") value = profile?.levelId ?? undefined;
    else if (dimension === "province") value = profile?.provinceId ?? undefined;
    else if (dimension === "school") value = profile?.schoolId ?? undefined;
    if (value) {
      if (!groups.has(value)) groups.set(value, []);
      groups.get(value)!.push(student.id);
    }
  }

  const results: Array<{ dimensionValue: string; metrics: any }> = [];
  const groupEntries = Array.from(groups.entries());
  for (const [dimensionValue] of groupEntries) {
    const result = await computeAdminMetrics({
      from: periodStart.toISOString(),
      to: periodEnd.toISOString(),
      ...(dimension === "subject" ? { subject: dimensionValue } : {}),
      ...(dimension === "level" ? { level: dimensionValue } : {}),
      ...(dimension === "province" ? { province: dimensionValue } : {}),
      ...(dimension === "school" ? { school: dimensionValue } : {}),
    });
    results.push({ dimensionValue, metrics: result });
  }

  logger.info({ dimension, groupCount: groups.size }, "Completed cohort aggregation");
  return results;
}
