import prisma from "./database.js";

export async function getOrCreateLearnerProfile(studentProfileId: string) {
  let profile = await prisma.learnerProfile.findUnique({ where: { studentId: studentProfileId } });
  if (!profile) {
    profile = await prisma.learnerProfile.create({ data: { studentId: studentProfileId } });
  }
  return profile;
}

export async function updateSubjectMastery(params: {
  studentProfileId: string;
  subjectId: string;
  score: number;
  completed: boolean;
  mastered: boolean;
}) {
  const existing = await prisma.subjectMastery.findUnique({
    where: { studentId_subjectId: { studentId: params.studentProfileId, subjectId: params.subjectId } },
  });

  const learnerProfile = await getOrCreateLearnerProfile(params.studentProfileId);
  const learnerProfileId = learnerProfile.id;

  if (existing) {
    const newCompleted = existing.lessonsCompleted + (params.completed ? 1 : 0);
    const newMastered = existing.lessonsMastered + (params.mastered ? 1 : 0);
    const oldTotal = existing.averageMasteryScore ?? 0;
    const avg = (oldTotal * existing.lessonsCompleted + params.score) / newCompleted;

    return prisma.subjectMastery.update({
      where: { studentId_subjectId: { studentId: params.studentProfileId, subjectId: params.subjectId } },
      data: {
        lessonsCompleted: newCompleted,
        lessonsMastered: newMastered,
        averageMasteryScore: avg,
        totalAttempts: { increment: 1 },
        learnerProfileId,
      },
    });
  }

  return prisma.subjectMastery.create({
    data: {
      studentId: params.studentProfileId,
      subjectId: params.subjectId,
      lessonsCompleted: params.completed ? 1 : 0,
      lessonsMastered: params.mastered ? 1 : 0,
      averageMasteryScore: params.score,
      totalAttempts: 1,
      learnerProfileId,
    },
  });
}

export async function updateTopicMastery(params: {
  studentProfileId: string;
  topicId: string;
  score: number;
  completed: boolean;
  mastered: boolean;
}) {
  const learnerProfile = await getOrCreateLearnerProfile(params.studentProfileId);

  const existing = await prisma.topicMastery.findUnique({
    where: { studentId_topicId: { studentId: params.studentProfileId, topicId: params.topicId } },
  });

  if (existing) {
    return prisma.topicMastery.update({
      where: { studentId_topicId: { studentId: params.studentProfileId, topicId: params.topicId } },
      data: {
        lessonsCompleted: { increment: params.completed ? 1 : 0 },
        lessonsMastered: { increment: params.mastered ? 1 : 0 },
        averageScore: params.score,
        learnerProfileId: learnerProfile.id,
      },
    });
  }

  return prisma.topicMastery.create({
    data: {
      studentId: params.studentProfileId,
      topicId: params.topicId,
      lessonsCompleted: params.completed ? 1 : 0,
      lessonsMastered: params.mastered ? 1 : 0,
      averageScore: params.score,
      learnerProfileId: learnerProfile.id,
    },
  });
}

export async function updateObjectiveMastery(params: {
  studentProfileId: string;
  objectiveId: string;
  correct: boolean;
}) {
  const existing = await prisma.objectiveMastery.findUnique({
    where: { studentId_objectiveId: { studentId: params.studentProfileId, objectiveId: params.objectiveId } },
  });

  if (existing) {
    const newCorrect = existing.correctCount + (params.correct ? 1 : 0);
    const newAttempts = existing.attempts + 1;
    return prisma.objectiveMastery.update({
      where: { studentId_objectiveId: { studentId: params.studentProfileId, objectiveId: params.objectiveId } },
      data: {
        attempts: newAttempts,
        correctCount: newCorrect,
        masteryLevel: newCorrect / newAttempts,
        lastAssessedAt: new Date(),
      },
    });
  }

  return prisma.objectiveMastery.create({
    data: {
      studentId: params.studentProfileId,
      objectiveId: params.objectiveId,
      masteryLevel: params.correct ? 1 : 0,
      attempts: 1,
      correctCount: params.correct ? 1 : 0,
      lastAssessedAt: new Date(),
    },
  });
}

export async function updateCompetencyMastery(params: {
  studentProfileId: string;
  competencyId: string;
  masteryLevel: number;
}) {
  const existing = await prisma.competencyMastery.findUnique({
    where: { studentId_competencyId: { studentId: params.studentProfileId, competencyId: params.competencyId } },
  });

  if (existing) {
    return prisma.competencyMastery.update({
      where: { studentId_competencyId: { studentId: params.studentProfileId, competencyId: params.competencyId } },
      data: {
        masteryLevel: (existing.masteryLevel + params.masteryLevel) / 2,
        evidenceCount: { increment: 1 },
        lastAssessedAt: new Date(),
      },
    });
  }

  return prisma.competencyMastery.create({
    data: {
      studentId: params.studentProfileId,
      competencyId: params.competencyId,
      masteryLevel: params.masteryLevel,
      evidenceCount: 1,
      lastAssessedAt: new Date(),
    },
  });
}

export async function getStudentMastery(studentProfileId: string) {
  const [subjects, topics, objectives, competencies, learnerProfile] = await Promise.all([
    prisma.subjectMastery.findMany({ where: { studentId: studentProfileId } }),
    prisma.topicMastery.findMany({ where: { studentId: studentProfileId } }),
    prisma.objectiveMastery.findMany({ where: { studentId: studentProfileId } }),
    prisma.competencyMastery.findMany({ where: { studentId: studentProfileId } }),
    prisma.learnerProfile.findUnique({ where: { studentId: studentProfileId } }),
  ]);

  return { learnerProfile, subjects, topics, objectives, competencies };
}

export async function createRemediationPlan(params: {
  studentProfileId: string;
  lessonId: string;
  quizLevel: string;
  weakConcepts: string[];
  weakObjectives: string[];
  recommendedSections: string[];
  recommendedFlashcards: string[];
  practiceActivities: string[];
}) {
  return prisma.remediationPlan.create({
    data: {
      studentId: params.studentProfileId,
      lessonId: params.lessonId,
      quizLevel: params.quizLevel as any,
      weakConcepts: params.weakConcepts,
      weakObjectives: params.weakObjectives,
      recommendedSections: params.recommendedSections,
      recommendedFlashcards: params.recommendedFlashcards,
      practiceActivities: params.practiceActivities,
    },
  });
}

export async function getRemediationPlans(studentProfileId: string) {
  return prisma.remediationPlan.findMany({
    where: { studentId: studentProfileId },
    orderBy: { createdAt: "desc" },
  });
}

export async function createInsight(params: {
  studentProfileId: string;
  insightType: string;
  description: string;
  evidence?: string;
  priority?: number;
}) {
  return prisma.learnerInsight.create({
    data: {
      studentId: params.studentProfileId,
      insightType: params.insightType,
      description: params.description,
      evidence: params.evidence ?? null,
      priority: params.priority ?? 0,
    },
  });
}

export async function getInsights(studentProfileId: string) {
  return prisma.learnerInsight.findMany({
    where: { studentId: studentProfileId },
    orderBy: [{ priority: "desc" }, { createdAt: "desc" }],
  });
}

export async function createRecommendation(params: {
  studentProfileId: string;
  subjectId?: string;
  topicId?: string;
  lessonId?: string;
  recommendationType: string;
  explanation: string;
  evidence?: string;
  priority?: number;
}) {
  return prisma.learningRecommendation.create({
    data: {
      studentId: params.studentProfileId,
      subjectId: params.subjectId ?? null,
      topicId: params.topicId ?? null,
      lessonId: params.lessonId ?? null,
      recommendationType: params.recommendationType,
      explanation: params.explanation,
      evidence: params.evidence ?? null,
      priority: params.priority ?? 0,
    },
  });
}

export async function getRecommendations(studentProfileId: string, parentVisible?: boolean) {
  const where: any = { studentId: studentProfileId };
  if (parentVisible !== undefined) where.parentVisible = parentVisible;
  return prisma.learningRecommendation.findMany({
    where,
    orderBy: [{ priority: "desc" }, { createdAt: "desc" }],
  });
}
