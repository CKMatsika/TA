import prisma from "../database.js";

const PRIORITY_LEVELS = ["LOW", "MEDIUM", "HIGH", "URGENT"] as const;

const ESTIMATED_MINUTES: Record<string, number> = {
  REVIEW_FLASHCARDS: 10,
  RETRY_QUIZ: 20,
  STUDY_LESSON: 30,
  PRACTICE_QUESTIONS: 15,
  WATCH_VIDEO: 12,
  TUTOR_SESSION: 25,
  REVISION_NOTES: 20,
  REVIEW_MISTAKES: 15,
  PEER_DISCUSSION: 20,
  PARENT_REVIEW: 10,
};

export async function generateRecommendations(studentId: string) {
  const now = new Date();

  const [snapshots, engagement, learnerProfile, examReadiness] = await Promise.all([
    prisma.masterySnapshot.findMany({
      where: {
        studentId,
        currentState: { in: ["AT_RISK_OF_DECAY", "NEEDS_RETEACHING", "DEVELOPING"] },
      },
    }),
    prisma.engagementScore.findUnique({ where: { studentId } }),
    prisma.learnerProfile.findUnique({ where: { studentId } }),
    prisma.examReadinessSnapshot.findFirst({
      where: { studentId },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  await prisma.explainableRecommendation.updateMany({
    where: { studentId, expiresAt: { lt: now }, status: { not: "EXPIRED" } },
    data: { status: "EXPIRED" },
  });

  const examNear = examReadiness && examReadiness.readiness !== "NOT_ENOUCH_DATA";
  const engagementScore = engagement?.engagementScore ?? 0.5;

  const recommendations: Array<{
    recommendationType: string;
    priority: string;
    title: string;
    description: string;
    evidenceSummary: string;
    evidence: any[];
    subjectId?: string;
    topicId?: string;
    objectiveId?: string;
    lessonId?: string;
    estimatedMinutes: number;
    expectedOutcome: string;
    alternativeAction: string;
    source: string;
    isActionable: boolean;
    generatedAt: Date;
    expiresAt: Date;
  }> = [];

  for (const snap of snapshots) {
    const isDecay = snap.currentState === "AT_RISK_OF_DECAY";
    const isReteach = snap.currentState === "NEEDS_RETEACHING";
    const isDeveloping = snap.currentState === "DEVELOPING";

    let priority = "MEDIUM";
    if (isDecay && examNear) priority = "URGENT";
    else if (isDecay) priority = "HIGH";
    else if (isReteach) priority = "HIGH";
    else if (isDeveloping && examNear) priority = "MEDIUM";

    if (isDecay) {
      recommendations.push({
        recommendationType: "REVIEW_FLASHCARDS",
        priority,
        title: "Review decaying knowledge",
        description: `Mastery of this objective has started to decay (score: ${snap.masteryScore}). Quick flashcard review can reinforce it.`,
        evidenceSummary: `Mastery score dropped. Last demonstrated ${snap.lastDemonstratedAt ? Math.floor((now.getTime() - snap.lastDemonstratedAt.getTime()) / 86400000) : "unknown"} days ago.`,
        evidence: [
          { type: "mastery_decay", currentState: snap.currentState, previousState: snap.previousState, masteryScore: snap.masteryScore, lastDemonstratedAt: snap.lastDemonstratedAt, stateChangedAt: snap.stateChangedAt },
        ],
        subjectId: snap.objectiveId ? undefined : undefined,
        objectiveId: snap.objectiveId,
        estimatedMinutes: ESTIMATED_MINUTES.REVIEW_FLASHCARDS,
        expectedOutcome: "Reinforce knowledge and prevent further decay",
        alternativeAction: "Complete a practice quiz on this topic",
        source: "mastery_decay",
        isActionable: true,
        generatedAt: now,
        expiresAt: new Date(now.getTime() + 14 * 86400000),
      });
    }

    if (isReteach || (isDeveloping && (snap.masteryScore ?? 0) < 0.5)) {
      recommendations.push({
        recommendationType: "STUDY_LESSON",
        priority,
        title: isReteach ? "Re-teach recommended" : "Continue developing mastery",
        description: `Mastery score is ${snap.masteryScore ?? 0}. Additional study and practice will help solidify understanding.`,
        evidenceSummary: `Current state: ${snap.currentState}. Evidence count: ${snap.evidenceCount}.`,
        evidence: [
          { type: "weak_mastery", currentState: snap.currentState, masteryScore: snap.masteryScore, evidenceCount: snap.evidenceCount, confidenceScore: snap.confidenceScore },
        ],
        subjectId: undefined,
        objectiveId: snap.objectiveId,
        estimatedMinutes: ESTIMATED_MINUTES.STUDY_LESSON,
        expectedOutcome: "Improve mastery score above threshold",
        alternativeAction: "Try practice questions instead",
        source: "weak_topic",
        isActionable: true,
        generatedAt: now,
        expiresAt: new Date(now.getTime() + 14 * 86400000),
      });
    }

    if (isDeveloping && (snap.masteryScore ?? 0) >= 0.5) {
      recommendations.push({
        recommendationType: "PRACTICE_QUESTIONS",
        priority,
        title: "Practice to reinforce understanding",
        description: `You're developing in this area (score: ${snap.masteryScore}). Targeted practice will help you reach mastery.`,
        evidenceSummary: `Mastery score: ${snap.masteryScore}, Confidence: ${snap.confidenceScore}.`,
        evidence: [
          { type: "approaching_mastery", currentState: snap.currentState, masteryScore: snap.masteryScore, confidenceScore: snap.confidenceScore },
        ],
        subjectId: undefined,
        objectiveId: snap.objectiveId,
        estimatedMinutes: ESTIMATED_MINUTES.PRACTICE_QUESTIONS,
        expectedOutcome: "Progress from DEVELOPING to APPROACHING_MASTERY",
        alternativeAction: "Review lesson content first",
        source: "weak_topic",
        isActionable: true,
        generatedAt: now,
        expiresAt: new Date(now.getTime() + 14 * 86400000),
      });
    }
  }

  if (examReadiness && examReadiness.readiness !== "ON_TRACK" && examReadiness.readiness !== "STRONG") {
    recommendations.push({
      recommendationType: "REVISION_NOTES",
      priority: examReadiness.readiness === "REVISION_REQUIRED" || examReadiness.readiness === "STARTING" ? "URGENT" : "HIGH",
      title: "Exam preparation needed",
      description: `Your exam readiness is "${examReadiness.readiness}". Focused revision is recommended to improve topic coverage and confidence.`,
      evidenceSummary: `Topic mastery coverage: ${Math.round(examReadiness.topicMasteryCoverage * 100)}%. Weak topics: ${examReadiness.weakTopicCount}.`,
      evidence: [
        { type: "exam_prep", readiness: examReadiness.readiness, topicMasteryCoverage: examReadiness.topicMasteryCoverage, weakTopicCount: examReadiness.weakTopicCount, objectiveCoverage: examReadiness.objectiveCoverage },
      ],
      subjectId: examReadiness.subjectId ?? undefined,
      estimatedMinutes: ESTIMATED_MINUTES.REVISION_NOTES,
      expectedOutcome: "Improve exam readiness level",
      alternativeAction: "Take a mock exam to assess current level",
      source: "exam_prep",
      isActionable: true,
      generatedAt: now,
      expiresAt: new Date(now.getTime() + 21 * 86400000),
    });
  }

  if (engagementScore < 0.3) {
    recommendations.push({
      recommendationType: "TUTOR_SESSION",
      priority: "HIGH",
      title: "Check in with learning coach",
      description: "Your engagement score is low. A coaching session can help identify challenges and get back on track.",
      evidenceSummary: `Engagement score: ${engagementScore}. Below threshold of 0.3.`,
      evidence: [
        { type: "low_engagement", engagementScore, threshold: 0.3, motivationIndicator: engagement?.motivationIndicator },
      ],
      estimatedMinutes: ESTIMATED_MINUTES.TUTOR_SESSION,
      expectedOutcome: "Improved engagement and motivation",
      alternativeAction: "Review your study schedule and set smaller goals",
      source: "engagement",
      isActionable: true,
      generatedAt: now,
      expiresAt: new Date(now.getTime() + 7 * 86400000),
    });
  }

  const created = [];
  for (const rec of recommendations) {
    const existing = await prisma.explainableRecommendation.findFirst({
      where: {
        studentId,
        recommendationType: rec.recommendationType,
        objectiveId: rec.objectiveId ?? undefined,
        status: { in: ["GENERATED", "VIEWED", "ACCEPTED"] },
        generatedAt: { gte: new Date(now.getTime() - 7 * 86400000) },
      },
    });
    if (!existing) {
      created.push(await prisma.explainableRecommendation.create({ data: { ...rec, studentId } }));
    }
  }

  return created;
}

export async function getRecommendations(studentId: string, status?: string, priority?: string) {
  const where: any = { studentId };
  if (status) where.status = status;
  if (priority) where.priority = priority;

  return prisma.explainableRecommendation.findMany({
    where,
    orderBy: [{ priority: "desc" }, { generatedAt: "desc" }],
  });
}

export async function updateRecommendationStatus(
  id: string,
  status: string,
  feedback?: { helpfulRating?: number; helpfulFeedback?: string; dismissedReason?: string },
) {
  const now = new Date();
  const data: any = { status };

  switch (status) {
    case "ACCEPTED":
      data.acceptedAt = now;
      break;
    case "COMPLETED":
      data.completedAt = now;
      break;
    case "DISMISSED":
      data.dismissedAt = now;
      data.dismissedReason = feedback?.dismissedReason;
      break;
  }

  if (feedback?.helpfulRating != null) data.helpfulRating = feedback.helpfulRating;
  if (feedback?.helpfulFeedback) data.helpfulFeedback = feedback.helpfulFeedback;

  return prisma.explainableRecommendation.update({ where: { id }, data });
}
