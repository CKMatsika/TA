import prisma from "./database.js";

export async function createQuiz(data: {
  title: string;
  description?: string;
  notebookId?: string;
  lessonId?: string;
  topicId?: string;
  subjectId?: string;
  gradeOrForm?: string;
  language?: string;
  creatorId: string;
  visibility?: string;
  isPractice?: boolean;
  isZimsec?: boolean;
  duration?: number;
}) {
  return prisma.quiz.create({
    data: {
      title: data.title,
      description: data.description,
      notebookId: data.notebookId,
      lessonId: data.lessonId,
      topicId: data.topicId,
      subjectId: data.subjectId,
      gradeOrForm: data.gradeOrForm,
      language: data.language ?? "en",
      creatorId: data.creatorId,
      visibility: (data.visibility as any) ?? "PRIVATE",
      isPractice: data.isPractice ?? false,
      isZimsec: data.isZimsec ?? false,
      duration: data.duration,
    },
  });
}

export async function getQuiz(id: string) {
  return prisma.quiz.findUnique({
    where: { id },
    include: {
      questions: { orderBy: { position: "asc" } },
      creator: { select: { id: true, name: true } },
      _count: { select: { attempts: true } },
    },
  });
}

export async function listQuizzes(filters?: {
  notebookId?: string;
  lessonId?: string;
  creatorId?: string;
  subjectId?: string;
  page?: number;
  pageSize?: number;
}) {
  const where: Record<string, unknown> = {};
  if (filters?.notebookId) where.notebookId = filters.notebookId;
  if (filters?.lessonId) where.lessonId = filters.lessonId;
  if (filters?.creatorId) where.creatorId = filters.creatorId;
  if (filters?.subjectId) where.subjectId = filters.subjectId;
  const page = filters?.page ?? 1;
  const pageSize = filters?.pageSize ?? 20;
  const [items, total] = await Promise.all([
    prisma.quiz.findMany({
      where,
      include: { creator: { select: { id: true, name: true } }, _count: { select: { questions: true } } },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.quiz.count({ where }),
  ]);
  return { items, total, page, pageSize, totalPages: Math.ceil(total / pageSize) };
}

export async function addQuestion(data: {
  quizId: string;
  type?: string;
  text: string;
  instructions?: string;
  options?: string[];
  correctAnswer: string;
  explanation?: string;
  marks?: number;
  difficulty?: string;
  cognitiveLevel?: string;
  sourceId?: string;
  chunkId?: string;
  markingGuide?: string;
  rubric?: string;
  estimatedTime?: number;
  isZimsec?: boolean;
  position?: number;
}) {
  const question = await prisma.question.create({
    data: {
      quizId: data.quizId,
      type: (data.type as any) ?? "MULTIPLE_CHOICE",
      text: data.text,
      instructions: data.instructions,
      options: JSON.stringify(data.options ?? []),
      correctAnswer: data.correctAnswer,
      explanation: data.explanation,
      marks: data.marks ?? 1,
      difficulty: (data.difficulty as any) ?? "MEDIUM",
      cognitiveLevel: data.cognitiveLevel,
      sourceId: data.sourceId,
      chunkId: data.chunkId,
      markingGuide: data.markingGuide,
      rubric: data.rubric,
      estimatedTime: data.estimatedTime,
      isZimsec: data.isZimsec ?? false,
      position: data.position ?? 0,
    },
  });
  await updateQuizTotalMarks(data.quizId);
  return question;
}

export async function bulkAddQuestions(quizId: string, questions: Array<{
  type?: string;
  text: string;
  instructions?: string;
  options?: string[];
  correctAnswer: string;
  explanation?: string;
  marks?: number;
  difficulty?: string;
  sourceId?: string;
  chunkId?: string;
  position?: number;
}>) {
  const results = await prisma.$transaction(
    questions.map((q, i) =>
      prisma.question.create({
        data: {
          quizId,
          type: (q.type as any) ?? "MULTIPLE_CHOICE",
          text: q.text,
          instructions: q.instructions,
          options: JSON.stringify(q.options ?? []),
          correctAnswer: q.correctAnswer,
          explanation: q.explanation,
          marks: q.marks ?? 1,
          difficulty: (q.difficulty as any) ?? "MEDIUM",
          sourceId: q.sourceId,
          chunkId: q.chunkId,
          position: q.position ?? i,
        },
      })
    )
  );
  await updateQuizTotalMarks(quizId);
  return results;
}

export async function updateQuizTotalMarks(quizId: string) {
  const result = await prisma.question.aggregate({
    where: { quizId },
    _sum: { marks: true },
  });
  await prisma.quiz.update({
    where: { id: quizId },
    data: { totalMarks: result._sum.marks ?? 0 },
  });
}

// ── Quiz Attempts ────────────────────────────────────────────────────────

export async function startAttempt(data: {
  quizId: string;
  studentId: string;
}) {
  const existing = await prisma.quizAttempt.findFirst({
    where: { quizId: data.quizId, studentId: data.studentId, completionState: "in_progress" },
  });
  if (existing) return existing;

  return prisma.quizAttempt.create({
    data: {
      quizId: data.quizId,
      studentId: data.studentId,
    },
  });
}

export async function submitAttempt(id: string, answers: Record<string, string>) {
  const attempt = await prisma.quizAttempt.findUnique({
    where: { id },
    include: { quiz: { include: { questions: true } } },
  });
  if (!attempt) throw new Error("Attempt not found");

  let score = 0;
  let totalMarks = 0;
  const feedback: Array<{ questionId: string; correct: boolean; explanation?: string }> = [];

  for (const question of attempt.quiz.questions) {
    totalMarks += question.marks;
    const studentAnswer = answers[question.id];
    const isCorrect = studentAnswer?.trim().toLowerCase() === question.correctAnswer.trim().toLowerCase();
    if (isCorrect) score += question.marks;
    feedback.push({
      questionId: question.id,
      correct: isCorrect,
      explanation: isCorrect ? undefined : question.explanation ?? undefined,
    });
  }

  const percentage = totalMarks > 0 ? (score / totalMarks) * 100 : 0;

  return prisma.quizAttempt.update({
    where: { id },
    data: {
      answers: JSON.stringify(answers),
      score,
      percentage,
      feedback: JSON.stringify(feedback),
      completionState: "completed",
      endTime: new Date(),
    },
  });
}

export async function getAttempt(id: string) {
  return prisma.quizAttempt.findUnique({
    where: { id },
    include: { quiz: true, student: { select: { id: true, name: true } } },
  });
}

export async function listAttempts(quizId: string, page = 1, pageSize = 20) {
  const where = { quizId };
  const [items, total] = await Promise.all([
    prisma.quizAttempt.findMany({
      where,
      include: { student: { select: { id: true, name: true } } },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.quizAttempt.count({ where }),
  ]);
  return { items, total, page, pageSize, totalPages: Math.ceil(total / pageSize) };
}

export async function deleteQuestion(id: string) {
  const question = await prisma.question.findUnique({ where: { id } });
  if (!question) throw new Error("Question not found");
  await prisma.question.delete({ where: { id } });
  await updateQuizTotalMarks(question.quizId);
}
