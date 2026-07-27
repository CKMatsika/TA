import prisma from "./database.js";
import { getDefaultAiProvider } from "./ai-provider.js";
import { defaultRegistry } from "./ai/index.js";
import { getActiveTemplate } from "./prompt-template-repository.js";
import { createJob, updateJobStatus, completeJob, failJob } from "./generation-queue.js";
import * as resourceRepo from "./resource-repository.js";

function truncate(s: string, max: number): string {
  return s.length > max ? s.slice(0, max) + "…" : s;
}

export async function buildSourceContext(sourceIds: string[], maxChunks = 50): Promise<string> {
  const sources = await prisma.source.findMany({
    where: { id: { in: sourceIds } },
    include: { chunks: { orderBy: { chunkIndex: "asc" }, take: 20 } },
  });

  const parts: string[] = [];
  let chunkCount = 0;

  for (const source of sources) {
    for (const chunk of source.chunks) {
      if (chunkCount >= maxChunks) break;
      parts.push(`[SRC-${source.id}-C${chunk.chunkIndex}] (${source.title})\n${chunk.text}`);
      chunkCount++;
    }
    if (chunkCount >= maxChunks) break;
  }

  return parts.join("\n\n---\n\n");
}

function fillTemplate(template: string, vars: Record<string, string>): string {
  let result = template;
  for (const [key, value] of Object.entries(vars)) {
    result = result.replace(new RegExp(`\\{\\{${key}\\}\\}`, "g"), value);
  }
  return result;
}

export async function generateResource(params: {
  resourceType: string;
  notebookId: string;
  lessonId?: string;
  title: string;
  sourceIds: string[];
  creatorId: string;
  language?: string;
  generationParams?: Record<string, unknown>;
  organisationId?: string;
  schoolId?: string;
  useMock?: boolean;
}) {
  const job = await createJob({
    userId: params.creatorId,
    resourceType: params.resourceType,
    notebookId: params.notebookId,
    organisationId: params.organisationId,
    schoolId: params.schoolId,
  });

  try {
    await updateJobStatus(job.id, "RETRIEVING_SOURCES", { progress: 10, stage: "retrieving_sources" });

    const sourceContext = await buildSourceContext(params.sourceIds);

    if (!sourceContext.trim()) {
      throw new Error("No source content found for the selected sources. Please ensure sources have been processed.");
    }

    await updateJobStatus(job.id, "GENERATING", { progress: 30, stage: "generating" });

    const template = await getActiveTemplate(params.resourceType as any, {
      organisationId: params.organisationId,
    });

    let raw: string;
    if (params.useMock) {
      const mockProvider = defaultRegistry.getProvider("mock")!;
      const response = await mockProvider.chat(
        [
          { role: "user", content: `Generate ${params.resourceType} for "${params.title}"\n\n${sourceContext}` },
        ],
        { jsonMode: true }
      );
      raw = response.content;
    } else {
      const systemInstructions = template?.systemInstructions ?? getDefaultSystemInstructions(params.resourceType);
      const userPrompt = template
        ? fillTemplate(template.userPromptTemplate, {
            title: params.title,
            sourceContext,
            language: params.language ?? "en",
            resourceType: params.resourceType,
          })
        : getDefaultUserPrompt(params.resourceType, params.title, sourceContext, params.language);

      const provider = getDefaultAiProvider();
      raw = await provider.chat(
        [
          { role: "system", content: systemInstructions },
          { role: "user", content: userPrompt },
        ],
        { jsonMode: true, temperature: 0.3, maxTokens: 4096 }
      );
    }

    await updateJobStatus(job.id, "VALIDATING", { progress: 60, stage: "validating" });

    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(raw);
    } catch {
      // Attempt one repair
      const provider = getDefaultAiProvider();
      const repaired = await provider.chat(
        [
          { role: "system", content: "You are a JSON repair assistant. Return ONLY valid JSON. No markdown, no explanation." },
          { role: "user", content: `Fix this JSON to be valid:\n${raw}` },
        ],
        { jsonMode: true, temperature: 0, maxTokens: 4096 }
      );
      parsed = JSON.parse(repaired);
    }

    await updateJobStatus(job.id, "SAVING", { progress: 80, stage: "saving" });

    const resource = await resourceRepo.createResource({
      notebookId: params.notebookId,
      lessonId: params.lessonId,
      resourceType: params.resourceType,
      title: (parsed.title as string) ?? params.title,
      contentJson: JSON.stringify(parsed),
      plainText: extractPlainText(parsed),
      creatorId: params.creatorId,
      organisationId: params.organisationId,
      schoolId: params.schoolId,
      aiProvider: params.useMock ? "mock" : process.env.AI_PROVIDER ?? "deepseek",
      aiModel: params.useMock ? "mock-v1" : process.env.DEEPSEEK_MODEL ?? "deepseek-chat",
      promptVersion: template?.version?.toString() ?? "1",
      generationParams: JSON.stringify(params.generationParams ?? {}),
    });

    // Save source references
    for (const sourceId of params.sourceIds) {
      await resourceRepo.addSourceRef({
        resourceId: resource.id,
        sourceId,
        chunkCount: 0,
      });
    }

    // Extract and save citations from content
    const citations = extractCitations(parsed, params.sourceIds);
    for (const cite of citations) {
      await resourceRepo.addCitation({
        resourceId: resource.id,
        sourceId: cite.sourceId,
        excerpt: cite.excerpt,
        pageNumber: cite.pageNumber,
      });
    }

    await completeJob(job.id, JSON.stringify({ resourceId: resource.id }), {
      tokenInput: raw.length,
      tokenOutput: raw.length,
    });

    return resource;
  } catch (err) {
    const error = err instanceof Error ? err.message : String(err);
    await failJob(job.id, error, error.includes("stack") ? error : undefined);
    throw err;
  }
}

function getDefaultSystemInstructions(resourceType: string): string {
  const base = `You are an expert educational content generator for Zimbabwean schools.
Always produce well-structured, curriculum-aligned educational content.
Output ONLY valid JSON matching the requested schema.
NEVER fabricate information not present in the source materials.
If the sources lack sufficient information, clearly state this in your output.
Always cite sources using [SRC-{sourceId}-C{chunkIndex}] markers where applicable.`;

  const specifics: Record<string, string> = {
    LESSON_SUMMARY: `${base}\nGenerate a lesson summary with: title, briefSummary, detailedSummary, keyPoints[], importantFacts[], definitions[], realLifeApplications[], revisionChecklist[], citations[].`,
    STUDY_GUIDE: `${base}\nGenerate a study guide with: title, learningObjectives[], prerequisites[], introduction, mainExplanation, keyConcepts[], definitions[], workedExamples[], activities[], revisionQuestions[], examTips[], summary, citations[].`,
    FAQ: `${base}\nGenerate FAQs with: title, items: [{ question, answer, difficulty, relatedTopic, citationIds[] }]. Generate 8-12 questions.`,
    BRIEFING_DOCUMENT: `${base}\nGenerate a briefing document with: title, sections: [{ heading, content, citationIds[] }], keyTerminology[], conclusions[].`,
    FLASHCARD_DECK: `${base}\nGenerate flashcards with: title, description, cards: [{ type, front, back, hint, explanation, difficulty }]. Generate 15-25 cards.`,
    QUIZ: `${base}\nGenerate a quiz with: title, questions: [{ type, text, options, correctAnswer, explanation, marks, difficulty }]. Generate 10-20 questions with varied difficulty.`,
    MIND_MAP: `${base}\nGenerate a mind map with: title, description, nodes: [{ id, type, label, description, position: {x,y}, citationIds[] }], edges: [{ id, source, target, label }].`,
    AUDIO_OVERVIEW: `${base}\nGenerate an audio overview script with: title, script: { sections: [{ heading, content, speaker, citationIds[] }] }, chapters: [{ title, description, startTime, endTime }].`,
    VIDEO_OVERVIEW: `${base}\nGenerate a video storyboard with: title, scenes: [{ sceneNumber, title, narration, onScreenText, visualType, duration, citationIds[] }], narrationScript, chapters: [{ title, startTime, endTime }].`,
    EXAM_GUIDE: `${base}\nGenerate an exam preparation guide with: title, sections: [{ heading, content }], practiceQuestions: [{ question, answer, marks }], examTips[].`,
    KEY_TERMS: `${base}\nGenerate key terminology with: terms: [{ term, definition, example, relatedTerms[] }].`,
    MISCONCEPTIONS: `${base}\nGenerate common misconceptions with: misconceptions: [{ statement, correction, explanation, source }].`,
    REVISION_NOTES: `${base}\nGenerate revision notes with: title, sections: [{ heading, content, keyPoints[] }], summary.`,
  };

  return specifics[resourceType] ?? base;
}

function getDefaultUserPrompt(resourceType: string, title: string, sourceContext: string, language?: string): string {
  return `Generate a ${resourceType.replace(/_/g, " ").toLowerCase()} for "${title}".
Language: ${language ?? "en"}

Use the following source materials as the basis for your generation:

${sourceContext}

Important rules:
1. Only use information from the sources above.
2. Cite sources using [SRC-{sourceId}-C{chunkIndex}] markers.
3. If the sources don't contain enough information, say so clearly.
4. Output ONLY valid JSON.`;
}

function generateMockResponse(resourceType: string, title: string, sourceContext: string): string {
  const mockData: Record<string, unknown> = {
    LESSON_SUMMARY: {
      title,
      briefSummary: `[MOCK] This is a generated summary for "${title}". In production, this would contain AI-generated content grounded in the provided sources.`,
      detailedSummary: `[MOCK] A comprehensive summary of "${title}" would be generated here based on the source materials provided. The AI would analyze all source chunks and synthesize the key information into a structured, curriculum-aligned summary suitable for Zimbabwean learners.`,
      keyPoints: [
        "Key concept 1 derived from source materials",
        "Key concept 2 with local examples",
        "Key concept 3 linking to curriculum objectives",
      ],
      importantFacts: ["Fact 1 from sources", "Fact 2 from sources"],
      definitions: [{ term: "Key Term", definition: "Definition from sources" }],
      realLifeApplications: ["Application 1 relevant to Zimbabwe", "Application 2"],
      revisionChecklist: ["Review key concepts", "Test understanding", "Practice examples"],
      citations: [],
    },
    STUDY_GUIDE: {
      title,
      learningObjectives: ["Understand the core concepts", "Apply knowledge to real scenarios"],
      prerequisites: ["Basic understanding of related topic"],
      introduction: `[MOCK] Introduction to "${title}" study guide.`,
      mainExplanation: `[MOCK] Main content explaining "${title}" in detail.`,
      keyConcepts: [{ concept: "Concept 1", explanation: "Explanation from sources" }],
      definitions: [{ term: "Term 1", definition: "Definition from sources" }],
      workedExamples: [{ title: "Example 1", steps: ["Step 1", "Step 2", "Step 3"] }],
      activities: ["Activity 1: Review source materials", "Activity 2: Practice questions"],
      revisionQuestions: ["Question 1 based on sources?", "Question 2?"],
      examTips: ["Tip 1: Focus on key terms", "Tip 2: Practice past papers"],
      summary: `[MOCK] Summary of "${title}" study guide.`,
      citations: [],
    },
    FAQ: {
      title,
      items: [
        { question: `What is ${title}?`, answer: "Answer from sources", difficulty: "easy", relatedTopic: title, citationIds: [] },
        { question: `Why is ${title} important?`, answer: "Importance explained", difficulty: "medium", relatedTopic: title, citationIds: [] },
      ],
    },
    BRIEFING_DOCUMENT: {
      title,
      sections: [
        { heading: "Background", content: `[MOCK] Background on "${title}"`, citationIds: [] },
        { heading: "Main Concepts", content: "Core concepts explanation", citationIds: [] },
      ],
      keyTerminology: [{ term: "Term 1", definition: "Definition" }],
      conclusions: ["Key conclusion from sources"],
    },
    FLASHCARD_DECK: {
      title,
      description: `Flashcard deck for "${title}"`,
      cards: [
        { type: "TERM_DEFINITION", front: "What is the key concept?", back: "The key concept is...", hint: "Think about the main principle", explanation: "Detailed explanation", difficulty: "medium" },
        { type: "QUESTION_ANSWER", front: "Explain the process.", back: "The process involves...", hint: "Follow the steps", explanation: "Step by step", difficulty: "hard" },
      ],
    },
    QUIZ: {
      title,
      questions: [
        { type: "MULTIPLE_CHOICE", text: `Which of the following best describes ${title}?`, options: ["Option A", "Option B", "Option C", "Option D"], correctAnswer: "Option A", explanation: "Explanation from sources", marks: 1, difficulty: "easy" },
        { type: "TRUE_FALSE", text: `Statement about ${title}`, options: ["True", "False"], correctAnswer: "True", explanation: "Reason from sources", marks: 1, difficulty: "easy" },
      ],
    },
    MIND_MAP: {
      title,
      description: `Mind map for "${title}"`,
      nodes: [
        { id: "root", type: "topic", label: title, description: "Central topic", position: { x: 400, y: 300 }, citationIds: [] },
        { id: "n1", type: "concept", label: "Concept 1", description: "First concept", position: { x: 200, y: 150 }, citationIds: [] },
        { id: "n2", type: "concept", label: "Concept 2", description: "Second concept", position: { x: 600, y: 150 }, citationIds: [] },
      ],
      edges: [
        { id: "e1", source: "root", target: "n1", label: "includes" },
        { id: "e2", source: "root", target: "n2", label: "includes" },
      ],
    },
    AUDIO_OVERVIEW: {
      title,
      script: {
        sections: [
          { heading: "Introduction", content: `Welcome to this audio overview of "${title}".`, speaker: "host", citationIds: [] },
          { heading: "Key Points", content: "Let's explore the main concepts.", speaker: "host", citationIds: [] },
        ],
      },
      chapters: [
        { title: "Introduction", description: "Opening remarks", startTime: 0, endTime: 30 },
        { title: "Main Content", description: "Core concepts", startTime: 30, endTime: 180 },
      ],
    },
    VIDEO_OVERVIEW: {
      title,
      scenes: [
        { sceneNumber: 1, title: "Title Slide", narration: `Welcome to "${title}"`, onScreenText: title, visualType: "title_card", duration: 5, citationIds: [] },
        { sceneNumber: 2, title: "Overview", narration: "This lesson covers...", onScreenText: "Lesson Overview", visualType: "text_slide", duration: 10, citationIds: [] },
      ],
      narrationScript: `Welcome to this video overview of ${title}.`,
      chapters: [
        { title: "Introduction", startTime: 0, endTime: 10 },
        { title: "Main Content", startTime: 10, endTime: 60 },
      ],
    },
    EXAM_GUIDE: {
      title,
      sections: [
        { heading: "Key Topics", content: "Important topics to review" },
        { heading: "Study Strategy", content: "How to prepare effectively" },
      ],
      practiceQuestions: [{ question: "Sample exam question?", answer: "Model answer", marks: 5 }],
      examTips: ["Tip 1", "Tip 2"],
    },
    KEY_TERMS: {
      terms: [
        { term: "Key Term 1", definition: "Definition from sources", example: "Example usage", relatedTerms: ["Related Term"] },
      ],
    },
    MISCONCEPTIONS: {
      misconceptions: [
        { statement: "Common wrong belief", correction: "The correct understanding", explanation: "Why this is wrong", source: "Source reference" },
      ],
    },
    REVISION_NOTES: {
      title,
      sections: [
        { heading: "Section 1", content: "Content from sources", keyPoints: ["Point 1", "Point 2"] },
      ],
      summary: `Revision summary for "${title}"`,
    },
  };

  return JSON.stringify(mockData[resourceType] ?? { title, content: "Mock content for " + resourceType });
}

function extractPlainText(data: Record<string, unknown>): string {
  const parts: string[] = [];
  if (data.title) parts.push(String(data.title));
  if (data.briefSummary) parts.push(String(data.briefSummary));
  if (data.detailedSummary) parts.push(String(data.detailedSummary));
  if (data.summary) parts.push(String(data.summary));
  if (data.introduction) parts.push(String(data.introduction));
  if (data.mainExplanation) parts.push(String(data.mainExplanation));
  if (data.narrationScript) parts.push(String(data.narrationScript));
  if (Array.isArray(data.keyPoints)) parts.push(...data.keyPoints.map(String));
  if (Array.isArray(data.sections)) {
    for (const s of data.sections) {
      if (typeof s === "object" && s !== null) {
        const sec = s as Record<string, unknown>;
        if (sec.heading) parts.push(String(sec.heading));
        if (sec.content) parts.push(String(sec.content));
      }
    }
  }
  if (Array.isArray(data.questions)) {
    for (const q of data.questions) {
      if (typeof q === "object" && q !== null) {
        const question = q as Record<string, unknown>;
        if (question.text) parts.push(String(question.text));
      }
    }
  }
  if (Array.isArray(data.cards)) {
    for (const c of data.cards) {
      if (typeof c === "object" && c !== null) {
        const card = c as Record<string, unknown>;
        if (card.front) parts.push(String(card.front));
        if (card.back) parts.push(String(card.back));
      }
    }
  }
  if (Array.isArray(data.terms)) {
    for (const t of data.terms) {
      if (typeof t === "object" && t !== null) {
        const term = t as Record<string, unknown>;
        if (term.term) parts.push(String(term.term));
        if (term.definition) parts.push(String(term.definition));
      }
    }
  }
  return parts.join("\n\n");
}

function extractCitations(data: Record<string, unknown>, sourceIds: string[]): Array<{
  sourceId: string;
  excerpt: string;
  pageNumber?: number;
}> {
  const citations: Array<{ sourceId: string; excerpt: string; pageNumber?: number }> = [];
  const citationRegex = /\[SRC-([a-f0-9-]+)-C(\d+)\]/g;
  const fullText = JSON.stringify(data);

  let match;
  while ((match = citationRegex.exec(fullText)) !== null) {
    const sourceId = match[1];
    if (sourceIds.includes(sourceId)) {
      citations.push({
        sourceId,
        excerpt: match[0],
      });
    }
  }

  return citations;
}
