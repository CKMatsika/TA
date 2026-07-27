import { defaultRegistry } from "./ai/index.js";

type CopilotAction =
  | "analyse_syllabus"
  | "extract_objectives"
  | "suggest_sequence"
  | "draft_lesson"
  | "generate_quiz"
  | "generate_flashcards"
  | "generate_script"
  | "check_alignment"
  | "check_reading_level"
  | "identify_issues";

const ACTION_PROMPTS: Record<CopilotAction, string> = {
  analyse_syllabus: "Analyse this syllabus document for the Zimbabwean curriculum. Identify key topics, learning objectives, prerequisite knowledge, assessment criteria, and suggested teaching hours.",
  extract_objectives: "Extract all measurable learning objectives from this content. Group by topic. Include the verb (Bloom's taxonomy level) and assessment method.",
  suggest_sequence: "Suggest an optimal teaching sequence for these topics, considering prerequisite knowledge, logical flow, and curriculum pacing for Zimbabwean schools.",
  draft_lesson: "Draft a complete lesson plan for a Zimbabwean classroom. Include: topic, duration, learning objectives, materials needed, introduction, main activities (with timing), assessment, differentiation, homework, and reflection prompts.",
  generate_quiz: "Generate a quiz aligned to the Zimbabwean curriculum. Include varied question types (MCQ, short answer, true/false) with mark schemes and difficulty ratings.",
  generate_flashcards: "Generate flashcards for key concepts and terminology. Include the term, definition, example, and a memory hint.",
  generate_script: "Generate a video or audio script for this lesson content. Write in conversational Zimbabwean English. Include timing cues, visual suggestions, and key talking points.",
  check_alignment: "Check if this content aligns with the stated Zimbabwean curriculum objectives. Identify gaps, overlaps, and misalignments.",
  check_reading_level: "Assess the reading level of this content. Is it appropriate for the target grade/form? Suggest simplifications for complex passages.",
  identify_issues: "Review this educational content for issues: factual accuracy, cultural relevance to Zimbabwe, age appropriateness, clarity, completeness, and potential misconceptions.",
};

export async function runCopilotAction(params: {
  action: CopilotAction;
  content?: string;
  sourceId?: string;
  lessonId?: string;
  subjectId?: string;
  levelId?: string;
  userId?: string;
}) {
  const actionPrompt = ACTION_PROMPTS[params.action];
  if (!actionPrompt) throw new Error(`Unknown copilot action: ${params.action}`);

  const contextParts: string[] = [
    `Action: ${params.action}`,
    actionPrompt,
    "",
  ];

  if (params.subjectId) contextParts.push(`Subject: ${params.subjectId}`);
  if (params.levelId) contextParts.push(`Level: ${params.levelId}`);
  if (params.content) contextParts.push(`\nContent to analyse:\n${params.content.slice(0, 8000)}`);

  const result = await defaultRegistry.chat(
    [
      {
        role: "system",
        content: "You are a Subject Specialist AI Copilot for Zimbabwean teachers on the Teacher Assistant platform. You help create and review curriculum-aligned educational content. Output in well-structured markdown.",
      },
      { role: "user", content: contextParts.join("\n") },
    ],
    { temperature: 0.2, maxTokens: 4096, feature: "copilot" }
  );

  return { action: params.action, response: result.content, usage: result.usage };
}

export async function draftLessonPlan(params: {
  subjectId: string;
  levelId: string;
  topic: string;
  duration?: number;
  objectives?: string[];
  priorKnowledge?: string[];
  resources?: string[];
}) {
  const prompt = `Draft a complete lesson plan for a Zimbabwean ${params.subjectId} class at ${params.levelId} level.

Topic: ${params.topic}
Duration: ${params.duration ?? 40} minutes
${params.objectives?.length ? `Learning Objectives:\n${params.objectives.map((o) => `- ${o}`).join("\n")}` : ""}
${params.priorKnowledge?.length ? `Prior Knowledge Required:\n${params.priorKnowledge.map((p) => `- ${p}`).join("\n")}` : ""}
${params.resources?.length ? `Available Resources:\n${params.resources.map((r) => `- ${r}`).join("\n")}` : ""}

Include: introduction (5 min), main activities (25 min), assessment (5 min), closure (5 min), homework suggestions, differentiation ideas.`;

  const result = await defaultRegistry.chat(
    [
      { role: "system", content: "You are a Subject Specialist AI Copilot for Zimbabwean teachers. Output well-structured markdown." },
      { role: "user", content: prompt },
    ],
    { temperature: 0.3, maxTokens: 4096, feature: "copilot" }
  );

  return { content: result.content, usage: result.usage };
}
