import prisma from "./database.js";
import { defaultRegistry } from "./ai/index.js";

export async function generateSummary(conversationId: string, studentId: string) {
  const messages = await prisma.tutorMessage.findMany({
    where: { conversationId },
    orderBy: { createdAt: "asc" },
    take: 200,
  });

  const conversation = await prisma.tutorConversation.findUnique({
    where: { id: conversationId },
  });
  if (!conversation) throw new Error("Tutor conversation not found");

  const transcript = messages.map((m) => `[${m.role}] ${m.content}`).join("\n\n");

  const prompt = `Analyse this tutor conversation and generate a structured summary.

Transcript:
${transcript}

Return valid JSON:
{
  "summary": "2-3 sentence concise summary",
  "key_concepts": ["concept1", "concept2"],
  "student_questions": ["question1"],
  "topics_covered": ["topic1"],
  "misconceptions": ["misconception1"],
  "recommended_followup": ["follow up action"]
}`;

  const result = await defaultRegistry.chat(
    [
      { role: "system", content: "You are an educational conversation analyst for a Zimbabwean tutoring platform. Output ONLY valid JSON." },
      { role: "user", content: prompt },
    ],
    { jsonMode: true, temperature: 0.2, maxTokens: 2048, feature: "tutor_summary", studentId }
  );

  const parsed = JSON.parse(result.content);

  return prisma.tutorSessionSummary.upsert({
    where: { conversationId },
    create: {
      conversationId,
      summary: parsed.summary ?? "",
      keyConcepts: JSON.stringify(parsed.key_concepts ?? []),
      studentQuestions: JSON.stringify(parsed.student_questions ?? []),
      topicsCovered: JSON.stringify(parsed.topics_covered ?? []),
      misconceptions: JSON.stringify(parsed.misconceptions ?? []),
      recommendedFollowup: JSON.stringify(parsed.recommended_followup ?? []),
    },
    update: {
      summary: parsed.summary ?? "",
      keyConcepts: JSON.stringify(parsed.key_concepts ?? []),
      studentQuestions: JSON.stringify(parsed.student_questions ?? []),
      topicsCovered: JSON.stringify(parsed.topics_covered ?? []),
      misconceptions: JSON.stringify(parsed.misconceptions ?? []),
      recommendedFollowup: JSON.stringify(parsed.recommended_followup ?? []),
    },
  });
}

export async function getSummary(conversationId: string) {
  return prisma.tutorSessionSummary.findUnique({
    where: { conversationId },
  });
}

export async function listStudentSummaries(studentId: string, limit = 20) {
  const conversations = await prisma.tutorConversation.findMany({
    where: { studentId },
    select: { id: true },
    orderBy: { updatedAt: "desc" },
    take: limit,
  });

  const ids = conversations.map((c) => c.id);
  if (ids.length === 0) return [];

  return prisma.tutorSessionSummary.findMany({
    where: { conversationId: { in: ids } },
    orderBy: { createdAt: "desc" },
  });
}
