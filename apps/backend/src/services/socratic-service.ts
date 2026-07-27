import prisma from "./database.js";
import { defaultRegistry } from "./ai/index.js";
import type { HomeworkHintLevel } from "@teacher-assistant/shared";

const HINT_LEVEL_PROMPTS: Record<HomeworkHintLevel, string> = {
  LEVEL_1_CONCEPT_REMINDER: "Give a very gentle reminder of the relevant concept or formula. Do NOT solve the problem. Just point the student to what topic this relates to.",
  LEVEL_2_DIRECTION: "Give a small directional nudge. Suggest what first step to think about. Do NOT give the answer or solve it fully.",
  LEVEL_3_PARTIAL_STEP: "Work through part of the first step together. Leave the rest for the student to complete. Use a questioning tone.",
  LEVEL_4_WORKED_SIMILAR_EXAMPLE: "Work through a similar but different example fully, then ask the student to apply the same approach to their question.",
  LEVEL_5_STRONG_GUIDANCE: "Provide stronger guidance. Break down the approach but leave the final calculation or answer for the student.",
};

export async function generateSocraticResponse(params: {
  sessionId: string;
  studentId: string;
  question: string;
  mode: string;
  subject?: string;
  topic?: string;
  context?: string;
  hintLevel?: HomeworkHintLevel;
}) {
  let modeInstruction: string;
  switch (params.mode) {
    case "EXPLAIN_CONCEPT":
      modeInstruction = "Explain the concept clearly. Use Zimbabwean examples. Check for understanding by asking a question at the end.";
      break;
    case "GIVE_HINT":
      const level = params.hintLevel ?? "LEVEL_2_DIRECTION";
      modeInstruction = HINT_LEVEL_PROMPTS[level] ?? HINT_LEVEL_PROMPTS.LEVEL_2_DIRECTION;
      break;
    case "SHOW_EXAMPLE":
      modeInstruction = "Show a worked example relevant to the question. Use Zimbabwean context. Explain each step.";
      break;
    case "CHECK_ATTEMPT":
      modeInstruction = "Review the student's attempted answer. Point out what they did correctly first, then gently guide them on what to improve.";
      break;
    case "GUIDING_QUESTIONS":
      modeInstruction = "Ask the student a series of guiding questions (Socratic method) to help them discover the answer themselves. Do not give the answer.";
      break;
    case "REVISE_FIRST":
      modeInstruction = "First revise the prerequisite knowledge needed for this question, then guide the student to apply it.";
      break;
    default:
      modeInstruction = "Help the student understand this question without giving away the answer directly.";
  }

  const recentMessages = await prisma.homeworkMessage.findMany({
    where: { sessionId: params.sessionId },
    orderBy: { createdAt: "asc" },
    take: 15,
  });

  const history = recentMessages.map((m) => `[${m.role}]: ${m.content}`).join("\n\n");

  const prompt = `A Zimbabwean student needs help with their homework.

Subject: ${params.subject ?? "General"}
Topic: ${params.topic ?? "General"}
${params.context ? `Additional context: ${params.context}` : ""}

Student's question: ${params.question}

${history ? `Conversation history:\n${history}` : ""}

${modeInstruction}

IMPORTANT:
- Do NOT give the final answer directly unless the student has tried multiple times.
- Use Zimbabwean currency, places, and examples.
- Be encouraging and positive.
- Keep language appropriate for a school student.`;

  const result = await defaultRegistry.chat(
    [
      {
        role: "system",
        content: "You are a Socratic homework assistant for Zimbabwean students on the Teacher Assistant platform. You guide students to discover answers themselves rather than giving them directly.",
      },
      { role: "user", content: prompt },
    ],
    { temperature: 0.3, maxTokens: 1024, feature: "homework", studentId: params.studentId }
  );

  const msg = await prisma.homeworkMessage.create({
    data: {
      sessionId: params.sessionId,
      role: "assistant",
      content: result.content,
      isHint: params.mode === "GIVE_HINT",
      isFinalAnswer: params.mode === "CHECK_ATTEMPT",
    },
  });

  return { message: msg, usage: result.usage };
}

export async function checkAttempt(params: {
  sessionId: string;
  studentId: string;
  question: string;
  studentAnswer: string;
  correctAnswer?: string;
  subject?: string;
}) {
  const prompt = `A Zimbabwean student answered a homework question.

Question: ${params.question}
Student's answer: ${params.studentAnswer}
${params.correctAnswer ? `Expected answer: ${params.correctAnswer}` : ""}

Analyse the student's answer:
1. Is it correct? If not, how close is it?
2. What's good about their approach?
3. What specific misconception or error do they have?
4. What's the next thing they should think about?

Be encouraging. Point out what they did RIGHT first, then guide on improvements.`;

  const result = await defaultRegistry.chat(
    [
      { role: "system", content: "You are a supportive homework checker for Zimbabwean students." },
      { role: "user", content: prompt },
    ],
    { temperature: 0.2, maxTokens: 1024, feature: "homework", studentId: params.studentId }
  );

  const msg = await prisma.homeworkMessage.create({
    data: {
      sessionId: params.sessionId,
      role: "assistant",
      content: result.content,
      isFinalAnswer: true,
    },
  });

  return { message: msg, usage: result.usage };
}

export async function getSessionSummary(sessionId: string) {
  const session = await prisma.homeworkSession.findUnique({
    where: { id: sessionId },
    include: { messages: { orderBy: { createdAt: "asc" } } },
  });
  if (!session) throw new Error("Session not found");

  const transcript = session.messages
    .filter((m) => m.role !== "system")
    .map((m) => `[${m.role.toUpperCase()}]: ${m.content.slice(0, 200)}`)
    .join("\n");

  const lastAssistantMsg = [...session.messages].reverse().find((m) => m.role === "assistant");

  return {
    id: session.id,
    question: session.question,
    subject: session.subject,
    topic: session.topic,
    mode: session.mode,
    status: session.status,
    messageCount: session.messages.length,
    lastResponse: lastAssistantMsg?.content ?? null,
    createdAt: session.createdAt,
  };
}
