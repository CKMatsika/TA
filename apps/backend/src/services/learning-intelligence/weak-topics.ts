import prisma from "../database.js";

export interface WeakTopicResult {
  subjectId?: string;
  topicId?: string;
  objectiveId?: string;
  masterScore?: number;
  confidenceScore?: number;
  evidenceCount: number;
  cause: "KNOWLEDGE_GAP" | "PREREQUISITE_GAP" | "COMMON_MISCONCEPTION" | "LOW_ENGAGEMENT" | "INSUFFICIENT_EVIDENCE";
  explanation: string;
  evidence: any[];
  detectedAt: Date;
}

export async function detectWeakTopics(studentId: string) {
  const now = new Date();
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 86400000);

  const [snapshots, recentQuizAttempts, practiceAttempts, learningEvents] = await Promise.all([
    prisma.masterySnapshot.findMany({
      where: { studentId, masteryScore: { lt: 0.6 } },
    }),
    prisma.quizAttempt.findMany({
      where: {
        studentId,
        createdAt: { gte: thirtyDaysAgo },
        percentage: { lt: 70 },
      },
      include: { quiz: { select: { subjectId: true, topicId: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.practiceAttempt.findMany({
      where: {
        studentId,
        isCorrect: false,
        createdAt: { gte: thirtyDaysAgo },
      },
      include: { question: { select: { subjectId: true, topicId: true, objectiveId: true } } },
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
    prisma.learningEvent.findMany({
      where: {
        studentId,
        timestamp: { gte: thirtyDaysAgo },
        OR: [
          { eventType: "HINT_REQUESTED" },
          { eventType: "LESSON_INCOMPLETE" },
        ],
      },
      orderBy: { timestamp: "desc" },
      take: 100,
    }),
  ]);

  const weakTopics: WeakTopicResult[] = [];

  for (const snap of snapshots) {
    const hasLowQuiz = recentQuizAttempts.some(
      (q) => q.quiz?.subjectId === snap.objectiveId || q.quiz?.topicId === snap.objectiveId,
    );
    const hasHints = learningEvents.some((e) => e.objectiveId === snap.objectiveId);

    const snapMastery = snap.masteryScore ?? 0;
    const snapConfidence = snap.confidenceScore ?? 0;

    let cause: WeakTopicResult["cause"];
    let explanation: string;

    if (snap.evidenceCount < 3) {
      cause = "INSUFFICIENT_EVIDENCE";
      explanation = `Only ${snap.evidenceCount} evidence points collected for this objective. More assessment data needed to determine true mastery level.`;
    } else if (hasLowQuiz) {
      cause = "KNOWLEDGE_GAP";
      explanation = `Quiz performance indicates incomplete understanding. Average score below 70% with mastery at ${Math.round(snapMastery * 100)}%.`;
    } else if (hasHints) {
      cause = "COMMON_MISCONCEPTION";
      explanation = `Repeated hint requests suggest confusion with core concepts in this area.`;
    } else if (snap.currentState === "DEVELOPING" && snapMastery < 0.4) {
      cause = "LOW_ENGAGEMENT";
      explanation = `Low mastery despite being in DEVELOPING state. Additional practice and engagement needed.`;
    } else {
      cause = "KNOWLEDGE_GAP";
      explanation = `Mastery score of ${Math.round(snapMastery * 100)}% indicates knowledge gaps that need addressing.`;
    }

    weakTopics.push({
      objectiveId: snap.objectiveId,
      masterScore: snapMastery,
      confidenceScore: snapConfidence,
      evidenceCount: snap.evidenceCount,
      cause,
      explanation,
      evidence: [
        {
          currentState: snap.currentState,
          previousState: snap.previousState,
          masteryScore: snapMastery,
          confidenceScore: snapConfidence,
          evidenceCount: snap.evidenceCount,
          independentEvidence: snap.independentEvidence,
          aiAssistedEvidence: snap.aiAssistedEvidence,
          officialEvidence: snap.officialEvidence,
          practiceEvidence: snap.practiceEvidence,
          revisionEvidence: snap.revisionEvidence,
          lastDemonstratedAt: snap.lastDemonstratedAt,
          stateChangedAt: snap.stateChangedAt,
          stateChangeReason: snap.stateChangeReason,
        },
      ],
      detectedAt: now,
    });
  }

  for (const attempt of recentQuizAttempts) {
    const alreadyCovered = weakTopics.some(
      (w) => w.objectiveId === attempt.quiz?.topicId || w.objectiveId === attempt.quiz?.subjectId,
    );
    if (!alreadyCovered && attempt.quiz) {
      weakTopics.push({
        subjectId: attempt.quiz.subjectId ?? undefined,
        topicId: attempt.quiz.topicId ?? undefined,
        masterScore: (attempt.percentage ?? 0) / 100,
        evidenceCount: 1,
        cause: "KNOWLEDGE_GAP",
        explanation: `Quiz score of ${attempt.percentage ?? 0}% indicates gaps in this topic area.`,
        evidence: [
          { type: "quiz_performance", quizId: attempt.quizId, score: attempt.score, percentage: attempt.percentage, attemptedAt: attempt.createdAt },
        ],
        detectedAt: now,
      });
    }
  }

  for (const pa of practiceAttempts) {
    if (!pa.question.objectiveId) continue;
    const alreadyCovered = weakTopics.some(
      (w) => w.objectiveId === pa.question.objectiveId,
    );
    if (!alreadyCovered) {
      weakTopics.push({
        subjectId: pa.question.subjectId ?? undefined,
        topicId: pa.question.topicId ?? undefined,
        objectiveId: pa.question.objectiveId ?? undefined,
        masterScore: 0,
        evidenceCount: 1,
        cause: "KNOWLEDGE_GAP",
        explanation: `Incorrect practice attempt suggests difficulty with this objective.`,
        evidence: [
          { type: "practice_incorrect", questionId: pa.questionId, attemptId: pa.id, hintUsed: pa.hintsUsed, responseTimeMs: pa.responseTimeMs },
        ],
        detectedAt: now,
      });
    }
  }

  return weakTopics;
}

export async function getWeakTopics(studentId: string) {
  return detectWeakTopics(studentId);
}

export async function getWeakTopicExplanation(studentId: string, topicId: string) {
  const [snapshots, quizAttempts, practiceAttempts, events] = await Promise.all([
    prisma.masterySnapshot.findMany({
      where: { studentId },
    }),
    prisma.quizAttempt.findMany({
      where: {
        studentId,
        quiz: { topicId },
      },
      include: { quiz: { select: { title: true } } },
      orderBy: { createdAt: "desc" },
      take: 10,
    }),
    prisma.practiceAttempt.findMany({
      where: {
        studentId,
        question: { topicId },
      },
      include: { question: { select: { questionText: true } } },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
    prisma.learningEvent.findMany({
      where: { studentId, topicId },
      orderBy: { timestamp: "desc" },
      take: 50,
    }),
  ]);

  const avgMastery = snapshots.length > 0
    ? snapshots.reduce((s, sn) => s + (sn.masteryScore ?? 0), 0) / snapshots.length
    : 0;
  const avgQuiz = quizAttempts.length > 0
    ? quizAttempts.reduce((s, q) => s + (q.percentage ?? 0), 0) / quizAttempts.length
    : 0;
  const incorrectCount = practiceAttempts.filter((p) => !p.isCorrect).length;
  const hintEvents = events.filter((e) => e.eventType === "HINT_REQUESTED").length;
  const incompleteEvents = events.filter((e) => e.eventType === "LESSON_INCOMPLETE").length;

  let cause: string;
  if (quizAttempts.length > 0 && avgQuiz < 60) cause = "KNOWLEDGE_GAP";
  else if (hintEvents > 3) cause = "COMMON_MISCONCEPTION";
  else if (incompleteEvents > 2) cause = "LOW_ENGAGEMENT";
  else if (snapshots.length < 3) cause = "INSUFFICIENT_EVIDENCE";
  else cause = "KNOWLEDGE_GAP";

  const explanations: string[] = [];
  if (avgMastery < 0.6) explanations.push(`Average mastery score across related objectives: ${Math.round(avgMastery * 100)}%.`);
  if (quizAttempts.length > 0) explanations.push(`Average quiz score: ${Math.round(avgQuiz)}%.`);
  if (incorrectCount > 0) explanations.push(`${incorrectCount} incorrect practice attempts recorded.`);
  if (hintEvents > 0) explanations.push(`${hintEvents} hint requests — suggests struggling with concepts.`);
  if (incompleteEvents > 0) explanations.push(`${incompleteEvents} incomplete lessons — may indicate low engagement.`);

  return {
    topicId,
    cause,
    averageMasteryScore: Math.round(avgMastery * 100) / 100,
    averageQuizPercentage: Math.round(avgQuiz),
    incorrectPracticeCount: incorrectCount,
    hintRequestCount: hintEvents,
    incompleteLessonCount: incompleteEvents,
    totalQuizAttempts: quizAttempts.length,
    totalPracticeAttempts: practiceAttempts.length,
    totalSnapshots: snapshots.length,
    explanations: explanations.length > 0 ? explanations : ["Insufficient data to determine cause."],
    recentQuizAttempts: quizAttempts.map((q) => ({
      quizTitle: q.quiz.title,
      percentage: q.percentage,
      attemptedAt: q.createdAt,
    })),
    recentPracticeErrors: practiceAttempts.filter((p) => !p.isCorrect).slice(0, 5).map((p) => ({
      question: p.question.questionText,
      isCorrect: p.isCorrect,
      hintsUsed: p.hintsUsed,
      attemptedAt: p.createdAt,
    })),
  };
}
