import prisma from "./database.js";

export async function recordStudySession(params: {
  studentId: string;
  sessionType: string;
  metadata?: Record<string, unknown>;
}) {
  return prisma.studySession.create({
    data: {
      studentId: params.studentId,
      sessionId: `session-${Date.now()}`,
      sessionType: params.sessionType,
      metadata: JSON.stringify(params.metadata ?? {}),
    },
  });
}

export async function endStudySession(sessionId: string) {
  return prisma.studySession.update({
    where: { id: sessionId },
    data: { endTime: new Date() },
  });
}

export async function recordFlashcardReview(params: {
  studentId: string;
  cardId: string;
  deckId: string;
  rating: number;
}) {
  const existing = await prisma.flashcardReview.findUnique({
    where: { studentId_cardId: { studentId: params.studentId, cardId: params.cardId } },
  });

  if (existing) {
    const newInterval = Math.max(1, Math.floor(existing.interval * (2.5 - (5 - params.rating) * 0.1)));
    const newStability = existing.stability + (0.1 - (5 - params.rating) * (0.08 + (5 - params.rating) * 0.02));

    return prisma.flashcardReview.update({
      where: { id: existing.id },
      data: {
        rating: params.rating,
        stability: Math.max(0, newStability),
        interval: newInterval,
        nextReview: new Date(Date.now() + newInterval * 86400000),
        reviewCount: { increment: 1 },
        correctCount: params.rating >= 3 ? { increment: 1 } : undefined,
        incorrectCount: params.rating < 3 ? { increment: 1 } : undefined,
        masteryStatus: newStability > 3 ? "mastered" : newStability > 1 ? "learning" : "new",
      },
    });
  }

  return prisma.flashcardReview.create({
    data: {
      studentId: params.studentId,
      cardId: params.cardId,
      deckId: params.deckId,
      rating: params.rating,
      stability: params.rating >= 3 ? 1 : 0,
      interval: params.rating >= 3 ? 1 : 0,
      nextReview: new Date(Date.now() + 86400000),
      reviewCount: 1,
      correctCount: params.rating >= 3 ? 1 : 0,
      incorrectCount: params.rating < 3 ? 1 : 0,
      masteryStatus: params.rating >= 3 ? "learning" : "new",
    },
  });
}

export async function submitQuizAttempt(params: {
  studentId: string;
  quizId: string;
  answers: Record<string, string>;
}) {
  const quiz = await prisma.quiz.findUnique({
    where: { id: params.quizId },
    include: { questions: true },
  });
  if (!quiz) throw new Error("Quiz not found");

  let score = 0;
  let totalMarks = 0;
  for (const question of quiz.questions) {
    totalMarks += question.marks;
    if (params.answers[question.id] === question.correctAnswer) {
      score += question.marks;
    }
  }

  const percentage = totalMarks > 0 ? (score / totalMarks) * 100 : 0;

  return prisma.quizAttempt.create({
    data: {
      quizId: params.quizId,
      studentId: params.studentId,
      answers: JSON.stringify(params.answers),
      score,
      percentage,
      completionState: "completed",
      endTime: new Date(),
    },
  });
}

export async function recordResourceView(params: {
  studentId: string;
  resourceId: string;
  resourceType: string;
}) {
  const existing = await prisma.resourceView.findFirst({
    where: { studentId: params.studentId, resourceId: params.resourceId },
  });

  if (existing) {
    return prisma.resourceView.update({
      where: { id: existing.id },
      data: {
        timeSpent: { increment: 1 },
        lastViewedAt: new Date(),
      },
    });
  }

  return prisma.resourceView.create({
    data: {
      studentId: params.studentId,
      resourceId: params.resourceId,
      resourceType: params.resourceType as any,
    },
  });
}

export async function getStudentDashboard(studentId: string) {
  const [flashcardStats, quizStats, studySessions, resourceViews] = await Promise.all([
    prisma.flashcardReview.groupBy({
      by: ["masteryStatus"],
      where: { studentId },
      _count: true,
    }),
    prisma.quizAttempt.findMany({
      where: { studentId },
      include: { quiz: { select: { title: true } } },
      orderBy: { createdAt: "desc" },
      take: 10,
    }),
    prisma.studySession.findMany({
      where: { studentId },
      orderBy: { startTime: "desc" },
      take: 10,
    }),
    prisma.resourceView.findMany({
      where: { studentId },
      orderBy: { lastViewedAt: "desc" },
      take: 10,
    }),
  ]);

  return { flashcardStats, quizStats, studySessions, resourceViews };
}
