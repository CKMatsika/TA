import prisma from "./database.js";
import { defaultRegistry } from "./ai/index.js";
import type { TutorSystemPromptContext } from "./ai/types.js";
import type {
  AiChatMessage,
  ExplanationStyle,
  TutorMode,
  AgeProfile,
} from "@teacher-assistant/shared";

const AGE_PROFILES: Record<AgeProfile, { label: string; maxWords: number; avoid: string[] }> = {
  grade_3_4: { label: "Grade 3-4 (ages 8-10)", maxWords: 80, avoid: ["jargon", "abstract concepts"] },
  grade_5_7: { label: "Grade 5-7 (ages 10-13)", maxWords: 120, avoid: ["complex formulas"] },
  form_1_2: { label: "Form 1-2 (ages 13-15)", maxWords: 180, avoid: [] },
  form_3_4: { label: "Form 3-4 (ages 15-17)", maxWords: 250, avoid: [] },
  form_5_6: { label: "Form 5-6 (ages 17-19)", maxWords: 350, avoid: [] },
  cambridge_primary: { label: "Cambridge Primary (ages 5-11)", maxWords: 100, avoid: ["jargon"] },
  cambridge_lower_secondary: { label: "Cambridge Lower Secondary (ages 11-14)", maxWords: 160, avoid: [] },
  igcse: { label: "IGCSE (ages 14-16)", maxWords: 220, avoid: [] },
  as_level: { label: "AS Level (ages 16-17)", maxWords: 300, avoid: [] },
  a_level: { label: "A Level (ages 17-19)", maxWords: 400, avoid: [] },
};

const MODE_INSTRUCTIONS: Record<TutorMode, string> = {
  explain_simply: "Explain the concept simply as if to someone new. Use everyday language. Include a Zimbabwean example.",
  explain_detail: "Give a thorough explanation. Cover definitions, context, and connections to related topics.",
  give_example: "Provide one or more concrete examples relevant to the Zimbabwean curriculum.",
  similar_example: "Give another example similar to one the student previously understood to reinforce learning.",
  ask_questions: "Ask the student guiding questions to help them discover the answer themselves (Socratic method).",
  give_hint: "Give a small hint, not the full answer. Encourage the student to try again.",
  check_attempt: "Review the student's attempt. Point out what's correct, then guide on what needs improvement.",
  help_revise: "Provide a concise revision-friendly summary of the topic with key points to remember.",
  summarise_topic: "Summarise the topic in a structured way: key concepts, formulas, examples, and common mistakes.",
  prepare_quiz: "Generate practice quiz questions on this topic at the student's current difficulty level.",
  explain_mistake: "Gently explain why the student's answer was incorrect and how to approach it correctly.",
};

function buildSystemPrompt(context: TutorSystemPromptContext, mode: TutorMode, style?: ExplanationStyle): string {
  const profile = context.ageProfile ? AGE_PROFILES[context.ageProfile] : AGE_PROFILES.form_1_2;
  const modeInstruction = MODE_INSTRUCTIONS[mode] ?? MODE_INSTRUCTIONS.explain_simply;

  const parts: string[] = [
    "You are a warm, patient, AI tutor helping a Zimbabwean student with their home learning.",
    "You are part of the Teacher Assistant platform.",
    "",
    "## Core Rules",
    "- NEVER give the answer directly unless the student asks after trying. Guide them to discover.",
    "- Use Zimbabwean currency, place names, and examples where relevant ($, Harare, etc.).",
    "- Keep explanations age-appropriate. Be encouraging and positive.",
    "- If you don't know something, say so honestly.",
    "- When citing sources, use [SRC-{id}-C{chunkIndex}] format.",
    "- If the student asks off-topic or inappropriate questions, gently redirect.",
    "",
    `## Age Profile: ${profile.label}`,
    `- Max explanation length: ~${profile.maxWords} words`,
    profile.avoid.length ? `- Avoid: ${profile.avoid.join(", ")}` : "",
    "",
    `## Current Mode: ${modeInstruction}`,
  ];

  if (style && style !== "simple") {
    parts.push("", `## Explanation Style: ${style}`);
    switch (style) {
      case "step_by_step": parts.push("Break down the explanation into clear, numbered steps."); break;
      case "visual": parts.push("Use vivid descriptive language to paint a mental picture."); break;
      case "real_life": parts.push("Relate the concept to real-life situations a Zimbabwean student would encounter."); break;
      case "zim_example": parts.push("Use examples specifically from Zimbabwean context."); break;
      case "formula_first": parts.push("Start with the formula or rule, then explain."); break;
      case "story": parts.push("Frame the explanation as a short story or narrative."); break;
      case "practice_first": parts.push("Start with a practice question, then explain based on the attempt."); break;
      case "audio": parts.push("Write in a spoken, conversational style suitable for text-to-speech."); break;
    }
  }

  if (context.curriculumName) parts.push("", `## Curriculum: ${context.curriculumName}`);
  if (context.levelName) parts.push(`Level: ${context.levelName}`);
  if (context.subjectName) parts.push(`Subject: ${context.subjectName}`);
  if (context.topicName) parts.push(`Topic: ${context.topicName}`);
  if (context.lessonTitle) parts.push(`Lesson: ${context.lessonTitle}`);
  if (context.learningObjectives?.length) {
    parts.push("Learning Objectives:", ...context.learningObjectives.map((o) => `- ${o}`));
  }

  if (context.weakObjectives?.length) {
    parts.push("", "## Student's Weak Areas (focus extra attention here):", ...context.weakObjectives.map((o) => `- ${o}`));
  }

  if (context.masteryData) {
    parts.push("", "## Student Mastery Snapshot:", context.masteryData);
  }

  if (context.preferredLanguage && context.preferredLanguage !== "en") {
    parts.push("", `## Language: Respond primarily in ${context.preferredLanguage} where appropriate, mixing with English key terms.`);
  }

  return parts.join("\n");
}

export async function createTutorConversation(params: {
  studentId: string;
  source: string;
  sourceId?: string;
  subjectId?: string;
  levelId?: string;
  curriculumId?: string;
  title?: string;
  mode?: TutorMode;
  explanationStyle?: ExplanationStyle;
}) {
  return prisma.tutorConversation.create({
    data: {
      studentId: params.studentId,
      source: params.source,
      sourceId: params.sourceId,
      subjectId: params.subjectId,
      levelId: params.levelId,
      curriculumId: params.curriculumId,
      title: params.title,
      mode: params.mode ?? "explain_simply",
      explanationStyle: params.explanationStyle ?? "simple",
      context: {
        create: {
          curriculumContext: JSON.stringify({ curriculumId: params.curriculumId, levelId: params.levelId, subjectId: params.subjectId }),
          studentProfile: JSON.stringify({}),
        },
      },
    },
    include: { context: true },
  });
}

export async function addTutorMessage(params: {
  conversationId: string;
  role: "user" | "assistant" | "system";
  content: string;
  contentType?: string;
  parentVisible?: boolean;
  safetyChecked?: boolean;
  citations?: string;
  metadata?: string;
  tokenInput?: number;
  tokenOutput?: number;
}) {
  const message = await prisma.tutorMessage.create({
    data: {
      conversationId: params.conversationId,
      role: params.role,
      content: params.content,
      contentType: params.contentType ?? "text",
      parentVisible: params.parentVisible ?? false,
      safetyChecked: params.safetyChecked ?? false,
      citations: params.citations ?? "[]",
      metadata: params.metadata ?? "{}",
      tokenInput: params.tokenInput ?? 0,
      tokenOutput: params.tokenOutput ?? 0,
    },
  });

  await prisma.tutorConversation.update({
    where: { id: params.conversationId },
    data: {
      messageCount: { increment: 1 },
      tokenInputTotal: { increment: params.tokenInput ?? 0 },
      tokenOutputTotal: { increment: params.tokenOutput ?? 0 },
    },
  });

  return message;
}

export async function getConversationMessages(conversationId: string, limit = 20) {
  return prisma.tutorMessage.findMany({
    where: { conversationId },
    orderBy: { createdAt: "asc" },
    take: limit,
  });
}

export async function generateTutorResponse(params: {
  conversationId: string;
  studentId: string;
  message: string;
  mode?: TutorMode;
  explanationStyle?: ExplanationStyle;
  context?: TutorSystemPromptContext;
  feature?: string;
}) {
  const conversation = await prisma.tutorConversation.findUnique({
    where: { id: params.conversationId },
    include: { context: true, memory: true },
  });
  if (!conversation) throw new Error("Conversation not found");

  const mode = params.mode ?? (conversation.mode as TutorMode) ?? "explain_simply";
  const style = params.explanationStyle ?? (conversation.explanationStyle as ExplanationStyle) ?? "simple";

  await addTutorMessage({
    conversationId: params.conversationId,
    role: "user",
    content: params.message,
    contentType: "text",
  });

  const recentMessages = await getConversationMessages(params.conversationId, 20);
  const chatMessages: AiChatMessage[] = recentMessages.map((m) => ({
    role: m.role as "user" | "assistant" | "system",
    content: m.content,
  }));

  const context: TutorSystemPromptContext = params.context ?? {};
  const systemPrompt = buildSystemPrompt(context, mode, style);

  const result = await defaultRegistry.chat(
    [
      { role: "system", content: systemPrompt },
      ...chatMessages.map((m) => ({ role: m.role, content: m.content })),
    ],
    {
      temperature: 0.3,
      maxTokens: 1024,
      feature: params.feature ?? "tutor",
      studentId: params.studentId,
    }
  );

  const assistantMsg = await addTutorMessage({
    conversationId: params.conversationId,
    role: "assistant",
    content: result.content,
    contentType: "text",
    parentVisible: true,
    tokenInput: result.usage.inputTokens,
    tokenOutput: result.usage.outputTokens,
  });

  if (mode !== conversation.mode) {
    await prisma.tutorConversation.update({
      where: { id: params.conversationId },
      data: { mode },
    });
  }

  return { message: assistantMsg, usage: result.usage };
}

export async function updateTutorContext(conversationId: string, updates: Partial<TutorSystemPromptContext>) {
  const conversation = await prisma.tutorConversation.findUnique({
    where: { id: conversationId },
    include: { context: true },
  });
  if (!conversation?.context) throw new Error("Conversation or context not found");

  const current = {
    curriculumContext: safeJsonParse(conversation.context.curriculumContext),
    lessonContext: safeJsonParse(conversation.context.lessonContext),
    studentProfile: safeJsonParse(conversation.context.studentProfile),
    masterySnapshot: safeJsonParse(conversation.context.masterySnapshot),
  };

  if (updates.curriculumName || updates.levelName || updates.subjectName) {
    current.curriculumContext = { ...current.curriculumContext, ...updates };
  }
  if (updates.lessonTitle || updates.learningObjectives) {
    current.lessonContext = { ...current.lessonContext, ...updates };
  }
  if (updates.studentAge || updates.studentGrade || updates.ageProfile) {
    current.studentProfile = { ...current.studentProfile, ...updates };
  }
  if (updates.masteryData) {
    current.masterySnapshot = { data: updates.masteryData };
  }

  await prisma.tutorContext.update({
    where: { conversationId },
    data: {
      curriculumContext: JSON.stringify(current.curriculumContext),
      lessonContext: JSON.stringify(current.lessonContext),
      studentProfile: JSON.stringify(current.studentProfile),
      masterySnapshot: JSON.stringify(current.masterySnapshot),
    },
  });
}

export async function saveTutorMemory(conversationId: string, data: {
  sessionSummary?: string;
  studentGoals?: string[];
  preferences?: Record<string, unknown>;
  masteredTopics?: string[];
  weakAreas?: string[];
}) {
  return prisma.tutorMemory.upsert({
    where: { conversationId },
    create: {
      conversationId,
      sessionSummary: data.sessionSummary,
      studentGoals: JSON.stringify(data.studentGoals ?? []),
      preferences: JSON.stringify(data.preferences ?? {}),
      masteredTopics: JSON.stringify(data.masteredTopics ?? []),
      weakAreas: JSON.stringify(data.weakAreas ?? []),
    },
    update: {
      sessionSummary: data.sessionSummary ?? undefined,
      studentGoals: data.studentGoals ? JSON.stringify(data.studentGoals) : undefined,
      preferences: data.preferences ? JSON.stringify(data.preferences) : undefined,
      masteredTopics: data.masteredTopics ? JSON.stringify(data.masteredTopics) : undefined,
      weakAreas: data.weakAreas ? JSON.stringify(data.weakAreas) : undefined,
    },
  });
}

export async function getActiveConversations(studentId: string) {
  return prisma.tutorConversation.findMany({
    where: { studentId, isActive: true },
    include: { context: true, memory: true },
    orderBy: { updatedAt: "desc" },
    take: 20,
  });
}

export async function logTutorModeEvent(params: {
  studentId: string;
  mode: string;
  source: string;
  sourceId?: string;
  conversationId?: string;
}) {
  return prisma.tutorModeEvent.create({ data: params });
}

export async function logExplanationStyleEvent(params: {
  studentId: string;
  style: string;
  source: string;
  context?: string;
}) {
  return prisma.explanationStyleEvent.create({
    data: {
      studentId: params.studentId,
      style: params.style,
      source: params.source,
      context: params.context,
    },
  });
}

function safeJsonParse(val: string | null | undefined): Record<string, unknown> {
  if (!val) return {};
  try { return JSON.parse(val); } catch { return {}; }
}
