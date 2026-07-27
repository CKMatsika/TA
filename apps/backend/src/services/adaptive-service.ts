import prisma from "./database.js";
import { defaultRegistry } from "./ai/index.js";
import type { DifficultyBand, QuestionType } from "@teacher-assistant/shared";

const DIFFICULTY_ORDER: DifficultyBand[] = ["FOUNDATION", "DEVELOPING", "PROFICIENT", "ADVANCED", "CHALLENGE"];

const DIFFICULTY_PROMPTS: Record<DifficultyBand, string> = {
  FOUNDATION: "Basic recall and recognition questions. One-step problems. Simple vocabulary. Multiple choice preferred.",
  DEVELOPING: "Basic application. Two-step problems. Some analysis required. Mix of MCQs and short answer.",
  PROFICIENT: "Application in familiar contexts. Multi-step problems. Explanation required. Full range of question types.",
  ADVANCED: "Complex application. Novel contexts. Multi-step reasoning. Extended response expected.",
  CHALLENGE: "Synthesis across topics. Complex multi-step problems. Abstract reasoning. Near exam-standard difficulty.",
};

export function determineDifficulty(band: DifficultyBand): DifficultyBand {
  const idx = DIFFICULTY_ORDER.indexOf(band);
  if (idx === -1) return "DEVELOPING";
  return band;
}

export function getNextDifficulty(currentScore: number, band: DifficultyBand): DifficultyBand {
  const idx = DIFFICULTY_ORDER.indexOf(band);
  if (idx === -1) return "DEVELOPING";

  if (currentScore >= 85 && idx < DIFFICULTY_ORDER.length - 1) return DIFFICULTY_ORDER[idx + 1];
  if (currentScore >= 70) return band;
  if (currentScore >= 50 && idx > 0) return DIFFICULTY_ORDER[idx - 1];
  if (currentScore < 50 && idx > 0) return DIFFICULTY_ORDER[idx - 1];

  return band;
}

export async function getOrCreateAdaptiveState(studentId: string, subjectId?: string) {
  const existing = await prisma.adaptiveDifficultyState.findUnique({
    where: { studentId },
  });
  if (existing) return existing;

  return prisma.adaptiveDifficultyState.create({
    data: {
      studentId,
      subjectId,
      currentBand: "DEVELOPING",
      currentScore: 0,
      recentScores: "[]",
      weakObjectiveIds: "[]",
    },
  });
}

export async function generatePracticeQuestions(params: {
  studentId: string;
  subjectId: string;
  topicId?: string;
  objectiveId?: string;
  count?: number;
  questionTypes?: QuestionType[];
  difficulty?: DifficultyBand;
}) {
  const adaptive = await getOrCreateAdaptiveState(params.studentId, params.subjectId);
  const band = params.difficulty ?? (adaptive.currentBand as DifficultyBand);

  const types = params.questionTypes?.length
    ? params.questionTypes.join(", ")
    : band === "FOUNDATION" ? "mcq, true_false"
    : band === "DEVELOPING" ? "mcq, true_false, short_answer"
    : "mcq, short_answer, calculation, explain_reasoning";

  const prompt = `Generate ${params.count ?? 5} practice questions for a Zimbabwean ${params.subjectId} student.
Difficulty: ${band} — ${DIFFICULTY_PROMPTS[band]}
${params.topicId ? `Topic ID: ${params.topicId}` : ""}
${params.objectiveId ? `Objective ID: ${params.objectiveId}` : ""}
Question types: ${types}

Return valid JSON: { "questions": [{ "questionType": string, "questionText": string, "options"?: string[], "correctAnswer": string, "explanation": string, "difficulty": string }] }`;

  const result = await defaultRegistry.chat(
    [
      { role: "system", content: "You generate curriculum-aligned practice questions for Zimbabwean students. Output ONLY valid JSON." },
      { role: "user", content: prompt },
    ],
    { jsonMode: true, temperature: 0.3, maxTokens: 4096, feature: "practice", studentId: params.studentId }
  );

  const parsed = JSON.parse(result.content);
  const questions = parsed.questions ?? [];

  const created = [];
  for (const q of questions) {
    const saved = await prisma.practiceQuestion.create({
      data: {
        studentId: params.studentId,
        subjectId: params.subjectId,
        topicId: params.topicId,
        objectiveId: params.objectiveId,
        questionType: q.questionType ?? "mcq",
        difficulty: band,
        questionText: q.questionText,
        options: q.options ? JSON.stringify(q.options) : "[]",
        correctAnswer: q.correctAnswer,
        explanation: q.explanation ?? "",
        distractorRationale: "{}",
        isAiGenerated: true,
        validationStatus: "PENDING",
      },
    });
    created.push(saved);
  }

  return created;
}

export async function recordPracticeAttempt(params: {
  questionId: string;
  studentId: string;
  studentAnswer: string;
  isCorrect: boolean;
  responseTimeMs?: number;
  hintsUsed?: number;
  confidence?: string;
}) {
  const attempt = await prisma.practiceAttempt.create({
    data: {
      questionId: params.questionId,
      studentId: params.studentId,
      studentAnswer: params.studentAnswer,
      isCorrect: params.isCorrect,
      responseTimeMs: params.responseTimeMs,
      hintsUsed: params.hintsUsed ?? 0,
      confidence: params.confidence,
    },
  });

  const question = await prisma.practiceQuestion.findUnique({
    where: { id: params.questionId },
  });
  if (!question) return attempt;

  const adaptive = await getOrCreateAdaptiveState(params.studentId, question.subjectId ?? undefined);
  const recent: number[] = JSON.parse(adaptive.recentScores ?? "[]");
  recent.push(params.isCorrect ? 100 : 0);
  if (recent.length > 10) recent.shift();

  const totalQuestions = adaptive.totalQuestions + 1;
  const correctQuestions = adaptive.correctQuestions + (params.isCorrect ? 1 : 0);
  const currentScore = totalQuestions > 0 ? (correctQuestions / totalQuestions) * 100 : 0;

  const newBand = getNextDifficulty(currentScore, adaptive.currentBand as DifficultyBand);

  await prisma.adaptiveDifficultyState.update({
    where: { studentId: params.studentId },
    data: {
      totalQuestions,
      correctQuestions,
      currentScore,
      currentBand: newBand,
      recentScores: JSON.stringify(recent),
    },
  });

  return attempt;
}

export async function getAdaptiveState(studentId: string) {
  const state = await prisma.adaptiveDifficultyState.findUnique({
    where: { studentId },
  });
  if (!state) return null;

  const recent = JSON.parse(state.recentScores ?? "[]");
  return {
    ...state,
    recent,
    currentBandLabel: state.currentBand,
    bandIndex: DIFFICULTY_ORDER.indexOf(state.currentBand as DifficultyBand),
    nextBand: getNextDifficulty(state.currentScore, state.currentBand as DifficultyBand),
  };
}

export async function getWeakObjectives(studentId: string, subjectId?: string) {
  const weak = await prisma.objectiveMastery.findMany({
    where: {
      studentId,
      ...(subjectId ? {} : {}),
    },
    orderBy: { masteryLevel: "asc" },
    take: 10,
  });

  return weak.filter((o) => o.masteryLevel < 60);
}
