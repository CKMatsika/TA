import prisma from "./database.js";

export async function createDeck(data: {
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
}) {
  return prisma.flashcardDeck.create({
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
    },
  });
}

export async function getDeck(id: string) {
  return prisma.flashcardDeck.findUnique({
    where: { id },
    include: {
      cards: { orderBy: { position: "asc" } },
      creator: { select: { id: true, name: true } },
    },
  });
}

export async function listDecks(filters?: {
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
    prisma.flashcardDeck.findMany({
      where,
      include: { creator: { select: { id: true, name: true } } },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.flashcardDeck.count({ where }),
  ]);
  return { items, total, page, pageSize, totalPages: Math.ceil(total / pageSize) };
}

export async function addCard(data: {
  deckId: string;
  type?: string;
  front: string;
  back: string;
  hint?: string;
  explanation?: string;
  difficulty?: string;
  tags?: string[];
  sourceId?: string;
  chunkId?: string;
  position?: number;
}) {
  const card = await prisma.flashcard.create({
    data: {
      deckId: data.deckId,
      type: (data.type as any) ?? "TERM_DEFINITION",
      front: data.front,
      back: data.back,
      hint: data.hint,
      explanation: data.explanation,
      difficulty: (data.difficulty as any) ?? "MEDIUM",
      tags: data.tags ?? [],
      sourceId: data.sourceId,
      chunkId: data.chunkId,
      position: data.position ?? 0,
    },
  });
  await prisma.flashcardDeck.update({
    where: { id: data.deckId },
    data: { cardCount: { increment: 1 } },
  });
  return card;
}

export async function bulkAddCards(deckId: string, cards: Array<{
  type?: string;
  front: string;
  back: string;
  hint?: string;
  explanation?: string;
  difficulty?: string;
  tags?: string[];
  sourceId?: string;
  chunkId?: string;
  position?: number;
}>) {
  const results = await prisma.$transaction(
    cards.map((c, i) =>
      prisma.flashcard.create({
        data: {
          deckId,
          type: (c.type as any) ?? "TERM_DEFINITION",
          front: c.front,
          back: c.back,
          hint: c.hint,
          explanation: c.explanation,
          difficulty: (c.difficulty as any) ?? "MEDIUM",
          tags: c.tags ?? [],
          sourceId: c.sourceId,
          chunkId: c.chunkId,
          position: c.position ?? i,
        },
      })
    )
  );
  await prisma.flashcardDeck.update({
    where: { id: deckId },
    data: { cardCount: results.length },
  });
  return results;
}

export async function deleteCard(id: string) {
  const card = await prisma.flashcard.findUnique({ where: { id } });
  if (!card) throw new Error("Card not found");
  await prisma.flashcard.delete({ where: { id } });
  await prisma.flashcardDeck.update({
    where: { id: card.deckId },
    data: { cardCount: { decrement: 1 } },
  });
}

// ── Spaced Repetition (SM-2 Algorithm) ──────────────────────────────────

export async function recordReview(data: {
  studentId: string;
  cardId: string;
  rating: number; // 0=Again, 1=Hard, 2=Good, 3=Easy
}) {
  const card = await prisma.flashcard.findUnique({ where: { id: data.cardId } });
  if (!card) throw new Error("Card not found");

  const existing = await prisma.flashcardReview.findUnique({
    where: { studentId_cardId: { studentId: data.studentId, cardId: data.cardId } },
  });

  const now = new Date();
  let stability = existing?.stability ?? 0;
  let difficulty = existing?.difficulty ?? 0;
  let interval = existing?.interval ?? 0;
  let reviewCount = (existing?.reviewCount ?? 0) + 1;
  let correctCount = existing?.correctCount ?? 0;
  let incorrectCount = existing?.incorrectCount ?? 0;

  if (data.rating >= 2) {
    correctCount++;
    if (reviewCount === 1) {
      interval = 1;
    } else if (reviewCount === 2) {
      interval = 6;
    } else {
      interval = Math.round(interval * (2.5 + difficulty * 0.1));
    }
    stability = Math.max(1, stability + (0.1 - (3 - data.rating) * (0.08 + (3 - data.rating) * 0.02)));
  } else {
    incorrectCount++;
    interval = 1;
    reviewCount = 1;
    stability = Math.max(1, stability * 0.5);
  }

  difficulty = Math.max(0, Math.min(1, difficulty + (1 / 17) * (8 - data.rating - difficulty * 10)));

  const nextReview = new Date(now.getTime() + interval * 24 * 60 * 60 * 1000);
  let masteryStatus = "new";
  if (correctCount >= 5 && stability > 2) masteryStatus = "mastered";
  else if (correctCount >= 2) masteryStatus = "learning";
  else if (incorrectCount > correctCount) masteryStatus = "difficult";

  const reviewData = {
    studentId: data.studentId,
    cardId: data.cardId,
    deckId: card.deckId,
    rating: data.rating,
    stability,
    difficulty,
    interval,
    nextReview,
    reviewCount,
    correctCount,
    incorrectCount,
    masteryStatus,
  };

  if (existing) {
    return prisma.flashcardReview.update({
      where: { id: existing.id },
      data: reviewData,
    });
  }
  return prisma.flashcardReview.create({ data: reviewData });
}

export async function getDueCards(studentId: string, deckId?: string) {
  const now = new Date();
  const where: Record<string, unknown> = {
    studentId,
    nextReview: { lte: now },
  };
  if (deckId) where.deckId = deckId;

  return prisma.flashcardReview.findMany({
    where,
    include: { card: true },
    orderBy: { nextReview: "asc" },
  });
}

export async function getStudentDeckProgress(studentId: string, deckId: string) {
  const reviews = await prisma.flashcardReview.findMany({
    where: { studentId, deckId },
  });
  const totalCards = await prisma.flashcard.count({ where: { deckId, isActive: true } });
  const mastered = reviews.filter((r) => r.masteryStatus === "mastered").length;
  const learning = reviews.filter((r) => r.masteryStatus === "learning").length;
  const difficult = reviews.filter((r) => r.masteryStatus === "difficult").length;
  const newCards = totalCards - reviews.length;

  return { totalCards, mastered, learning, difficult, newCards, reviewed: reviews.length };
}
