import prisma from "./database.js";
import { defaultRegistry } from "./ai/index.js";

export async function analyseKnowledgeGaps(studentId: string, lessonId: string) {
  const summaries = await prisma.tutorSessionSummary.findMany({
    where: { conversation: { studentId } },
    orderBy: { createdAt: "desc" },
    take: 20,
  });

  const misconceptions = summaries.flatMap((s) => {
    try { return JSON.parse(s.misconceptions ?? "[]"); } catch { return []; }
  }).filter(Boolean);
  const uniqueGaps = [...new Set(misconceptions)] as string[];

  const prompt = `A student has these misconceptions/gaps: ${uniqueGaps.join(", ")}.

Generate a knowledge gap analysis and remediation plan.

Return valid JSON:
{
  "knowledge_gaps": [
    {
      "concept": string,
      "mastery_level": "none" | "basic" | "partial",
      "prerequisites": string[],
      "related_topics": string[]
    }
  ],
  "remediation_path": string[],
  "suggested_activities": string[],
  "estimated_hours_to_catch_up": number,
  "recommended_tutor_mode": string
}`;

  const result = await defaultRegistry.chat(
    [
      { role: "system", content: "You are an educational diagnostician for a Zimbabwean tutoring platform. Output ONLY valid JSON." },
      { role: "user", content: prompt },
    ],
    { jsonMode: true, temperature: 0.3, maxTokens: 2048, feature: "remediation", studentId }
  );

  return { ...JSON.parse(result.content), uniqueGaps };
}

export async function createRemediationPlan(params: {
  studentId: string;
  lessonId: string;
  quizLevel: "BEGINNER" | "INTERMEDIATE" | "ADVANCED";
  weakConcepts?: string[];
  weakObjectives?: string[];
  recommendedSections?: string[];
  recommendedFlashcards?: string[];
  practiceActivities?: string[];
}) {
  return prisma.remediationPlan.create({
    data: {
      studentId: params.studentId,
      lessonId: params.lessonId,
      quizLevel: params.quizLevel,
      weakConcepts: params.weakConcepts ?? [],
      weakObjectives: params.weakObjectives ?? [],
      recommendedSections: params.recommendedSections ?? [],
      recommendedFlashcards: params.recommendedFlashcards ?? [],
      practiceActivities: params.practiceActivities ?? [],
      status: "active",
    },
  });
}

export async function getRemediationPlan(planId: string) {
  return prisma.remediationPlan.findUnique({ where: { id: planId } });
}

export async function listRemediationPlans(studentId: string) {
  return prisma.remediationPlan.findMany({
    where: { studentId },
    orderBy: { createdAt: "desc" },
  });
}

export async function updateRemediationPlanStatus(planId: string, status: string) {
  const data: Record<string, unknown> = { status };
  if (status === "completed") data.completedAt = new Date();
  return prisma.remediationPlan.update({ where: { id: planId }, data });
}

export async function generatePracticeForGaps(
  studentId: string,
  gaps: string[],
  count = 5
) {
  const prompt = `Generate ${count} practice questions to help a student master these concepts: ${gaps.join(", ")}.

Return valid JSON:
{
  "questions": [
    {
      "question": string,
      "options": string[],
      "correctAnswer": string,
      "hint": string,
      "concept": string,
      "difficulty": "basic" | "intermediate" | "advanced"
    }
  ]
}`;

  const result = await defaultRegistry.chat(
    [
      { role: "system", content: "You are a practice question generator for a Zimbabwean tutoring platform. Output ONLY valid JSON." },
      { role: "user", content: prompt },
    ],
    { jsonMode: true, temperature: 0.4, maxTokens: 3072, feature: "gap_practice", studentId }
  );

  return JSON.parse(result.content);
}
