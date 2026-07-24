import { Router } from "express";
import { v4 as uuid } from "uuid";
import type { StudyAidSet, Language } from "@teacher-assistant/shared";
import { callDeepSeek, parseJsonResponse, DeepSeekError } from "../lib/deepseek.js";
import { lessons } from "./lessons.js";

const router = Router({ mergeParams: true });

// In-memory demo store — replace with a real database.
// Keyed loosely: filter by lessonId on read.
const studyAidSets: StudyAidSet[] = [];

const LANGUAGE_NAMES: Record<Language, string> = {
  en: "English",
  sn: "Shona",
  nd: "Ndebele",
};

function buildPrompt(lesson: (typeof lessons)[number], language: Language) {
  const languageName = LANGUAGE_NAMES[language];
  return [
    {
      role: "system" as const,
      content:
        "You create home-study materials for a child based on a lesson their " +
        "teacher taught in class. The child, not the teacher, is the audience — " +
        "write at a level a school-age child can follow on their own at home, " +
        `in ${languageName}. Base everything ONLY on the lesson details given; ` +
        "do not invent content outside the lesson's topic and objectives. " +
        'Respond with ONLY a JSON object, no markdown, matching exactly this shape: ' +
        `{"summary": string, "glossary": [{"term": string, "definition": string}], ` +
        `"quiz": [{"question": string, "options": string[4], "answer": string, "explanation": string}], ` +
        `"workedExamples": [{"title": string, "steps": string[]}], "audioScript": string}. ` +
        "Include 4-6 glossary terms, 5 quiz questions (multiple choice, 4 options each), " +
        "and 1-3 worked examples if the topic involves a procedure (e.g. maths/science); " +
        "otherwise workedExamples can be an empty array. audioScript should be a short, " +
        "warm, spoken-style read-through of the summary suitable for text-to-speech.",
    },
    {
      role: "user" as const,
      content: JSON.stringify({
        lessonTitle: lesson.title,
        term: lesson.term,
        week: lesson.week,
        objectives: lesson.objectives,
        activities: lesson.activities,
      }),
    },
  ];
}

// Generate a study-aid set for a lesson. Idempotent-ish: calling again for
// the same language creates a new set (useful for "regenerate" so the quiz
// isn't just memorized).
router.post("/", async (req, res) => {
  const { lessonId } = req.params as { lessonId: string };
  const language: Language = (req.body?.language as Language) ?? "en";

  const lesson = lessons.find((l) => l.id === lessonId);
  if (!lesson) {
    return res.status(404).json({ error: "Lesson not found" });
  }

  try {
    const raw = await callDeepSeek(buildPrompt(lesson, language), { jsonMode: true });
    const parsed = parseJsonResponse<
      Omit<StudyAidSet, "id" | "lessonId" | "language" | "createdAt">
    >(raw);

    const studyAidSet: StudyAidSet = {
      id: uuid(),
      lessonId,
      language,
      createdAt: new Date().toISOString(),
      summary: parsed.summary,
      glossary: parsed.glossary ?? [],
      quiz: parsed.quiz ?? [],
      workedExamples: parsed.workedExamples ?? [],
      audioScript: parsed.audioScript ?? "",
    };

    studyAidSets.push(studyAidSet);
    res.status(201).json(studyAidSet);
  } catch (err) {
    if (err instanceof DeepSeekError) {
      return res.status(502).json({ error: err.message });
    }
    if (err instanceof SyntaxError) {
      return res
        .status(502)
        .json({ error: "Model returned malformed JSON — try again." });
    }
    res.status(500).json({ error: (err as Error).message });
  }
});

router.get("/", (req, res) => {
  const { lessonId } = req.params as { lessonId: string };
  res.json(studyAidSets.filter((s) => s.lessonId === lessonId));
});

export default router;
