import prisma from "./database.js";
import { defaultRegistry } from "./ai/index.js";

export async function createWritingSession(params: {
  studentId: string;
  title: string;
  prompt?: string;
}) {
  return prisma.writingSession.create({
    data: {
      studentId: params.studentId,
      title: params.title,
      prompt: params.prompt,
      stage: "understand",
    },
  });
}

export async function getWritingSession(sessionId: string) {
  return prisma.writingSession.findUnique({
    where: { id: sessionId },
    include: { drafts: { orderBy: { version: "desc" } } },
  });
}

export async function getStudentWritingSessions(studentId: string) {
  return prisma.writingSession.findMany({
    where: { studentId },
    include: { drafts: { orderBy: { version: "desc" }, take: 1 } },
    orderBy: { updatedAt: "desc" },
    take: 20,
  });
}

export async function saveDraft(params: {
  sessionId: string;
  content: string;
  changesFromPrevious?: string;
}) {
  const session = await prisma.writingSession.findUnique({
    where: { id: params.sessionId },
    include: { drafts: { orderBy: { version: "desc" }, take: 1 } },
  });
  if (!session) throw new Error("Session not found");

  const version = (session.drafts[0]?.version ?? 0) + 1;

  const draft = await prisma.writingDraft.create({
    data: {
      sessionId: params.sessionId,
      version,
      content: params.content,
      changesFromPrevious: params.changesFromPrevious ?? "{}",
    },
  });

  return draft;
}

export async function generateWritingFeedback(params: {
  sessionId: string;
  studentId: string;
  draftVersion: number;
}) {
  const session = await prisma.writingSession.findUnique({
    where: { id: params.sessionId },
    include: { drafts: { where: { version: params.draftVersion } } },
  });
  if (!session || !session.drafts[0]) throw new Error("Draft not found");

  const draft = session.drafts[0];

  const prompt = `You are a writing tutor helping a Zimbabwean student improve their writing.

Title: ${session.title}
${session.prompt ? `Prompt: ${session.prompt}` : ""}
Current stage: ${session.stage}

Student's draft (v${draft.version}):
${draft.content.slice(0, 5000)}

Provide constructive feedback. Consider:
1. Structure and organisation
2. Clarity of arguments/ideas
3. Grammar and language
4. Zimbabwe curriculum expectations
5. Specific suggestions for improvement

Return valid JSON: {
  "overallFeedback": string,
  "strengths": string[],
  "areasForImprovement": string[],
  "specificSuggestions": { "originalText"?: string, "suggestion": string, "reason": string }[],
  "revisedExcerpt"?: string,
  "nextStage": string
}`;

  const result = await defaultRegistry.chat(
    [
      { role: "system", content: "You are a writing tutor for Zimbabwean students. Output ONLY valid JSON." },
      { role: "user", content: prompt },
    ],
    { jsonMode: true, temperature: 0.3, maxTokens: 2048, feature: "writing", studentId: params.studentId }
  );

  const parsed = JSON.parse(result.content);

  await prisma.writingDraft.update({
    where: { id: draft.id },
    data: { aiFeedback: JSON.stringify(parsed) },
  });

  if (parsed.nextStage) {
    await prisma.writingSession.update({
      where: { id: params.sessionId },
      data: { stage: parsed.nextStage },
    });
  }

  return parsed;
}

export async function updateWritingStage(sessionId: string, stage: string) {
  const validStages = ["understand", "brainstorm", "outline", "draft", "feedback", "revision", "final_review"];
  if (!validStages.includes(stage)) throw new Error(`Invalid stage: ${stage}`);

  return prisma.writingSession.update({
    where: { id: sessionId },
    data: { stage },
  });
}
