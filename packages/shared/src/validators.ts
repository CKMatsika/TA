import { z } from "zod";

export const AiChatMessageSchema = z.object({
  role: z.enum(["user", "assistant", "system"]),
  content: z.string().min(1),
  citations: z.array(z.object({
    sourceId: z.string(),
    sourceTitle: z.string(),
    excerpt: z.string(),
    pageNumber: z.number().optional(),
    section: z.string().optional(),
    type: z.enum(["lesson", "syllabus", "upload", "notebook", "flashcard"]).optional(),
  })).optional(),
});

export const AiGenerationRequestSchema = z.object({
  messages: z.array(AiChatMessageSchema).min(1),
  systemPrompt: z.string().optional(),
  maxTokens: z.number().int().positive().max(128000).optional(),
  temperature: z.number().min(0).max(2).optional(),
  jsonMode: z.boolean().optional(),
  feature: z.string().optional(),
  studentId: z.string().uuid().optional(),
  traceId: z.string().optional(),
});

export const AiGenerationResponseSchema = z.object({
  content: z.string(),
  usage: z.object({
    inputTokens: z.number().int().nonnegative(),
    outputTokens: z.number().int().nonnegative(),
    estimatedCost: z.number().nonnegative(),
    durationMs: z.number().nonnegative(),
    provider: z.string(),
    model: z.string(),
  }),
  traceId: z.string(),
  citations: z.array(z.object({
    sourceId: z.string(),
    sourceTitle: z.string(),
    excerpt: z.string(),
    pageNumber: z.number().optional(),
    section: z.string().optional(),
    type: z.enum(["lesson", "syllabus", "upload", "notebook", "flashcard"]).optional(),
  })).optional(),
});

export const TutorModeSchema = z.enum([
  "explain_simply", "explain_detail", "give_example", "similar_example",
  "ask_questions", "give_hint", "check_attempt", "help_revise",
  "summarise_topic", "prepare_quiz", "explain_mistake",
]);

export const TutorSourceSchema = z.enum(["lesson", "notebook", "homework", "revision", "remediation", "practice", "subject"]);

export const ExplanationStyleSchema = z.enum([
  "simple", "step_by_step", "visual", "real_life", "zim_example",
  "formula_first", "story", "practice_first", "audio",
]);

export const DifficultyBandSchema = z.enum(["FOUNDATION", "DEVELOPING", "PROFICIENT", "ADVANCED", "CHALLENGE"]);

export const HomeworkModeSchema = z.enum([
  "EXPLAIN_CONCEPT", "GIVE_HINT", "SHOW_EXAMPLE", "CHECK_ATTEMPT",
  "GUIDING_QUESTIONS", "REVISE_FIRST",
]);

export const PracticeQuestionRequestSchema = z.object({
  subjectId: z.string().min(1),
  topicId: z.string().optional(),
  objectiveId: z.string().optional(),
  difficulty: DifficultyBandSchema,
  count: z.number().int().positive().max(50).optional(),
  questionTypes: z.array(z.enum([
    "mcq", "true_false", "short_answer", "matching", "fill_blank",
    "calculation", "explain_reasoning", "diagram", "scenario",
  ])).optional(),
});

export const RevisionPlanRequestSchema = z.object({
  studentId: z.string().min(1),
  subjects: z.array(z.string()).min(1),
  availableMinutesPerDay: z.number().int().positive(),
  weakTopics: z.array(z.string()).optional(),
  upcomingAssessments: z.array(z.object({
    subject: z.string(),
    date: z.string(),
  })).optional(),
  preferredSessionLength: z.number().int().positive().optional(),
});

export const TutorConversationCreateSchema = z.object({
  studentId: z.string().min(1),
  source: TutorSourceSchema,
  sourceId: z.string().optional(),
  subjectId: z.string().optional(),
  levelId: z.string().optional(),
  curriculumId: z.string().optional(),
  mode: TutorModeSchema.optional(),
  explanationStyle: ExplanationStyleSchema.optional(),
});

export const CopilotRequestSchema = z.object({
  type: z.enum([
    "analyse_syllabus", "extract_objectives", "suggest_sequence",
    "draft_lesson", "generate_quiz", "generate_flashcards",
    "generate_script", "check_alignment", "check_reading_level", "identify_issues",
  ]),
  sourceId: z.string().optional(),
  lessonId: z.string().optional(),
  subjectId: z.string().optional(),
  levelId: z.string().optional(),
});

export const ParentGuidanceRequestSchema = z.object({
  studentId: z.string().min(1),
  type: z.enum(["weekly", "daily", "alert", "positive"]),
  periodStart: z.string().optional(),
  periodEnd: z.string().optional(),
});

export const HomeworkSessionCreateSchema = z.object({
  studentProfileId: z.string().min(1),
  question: z.string().min(1),
  subject: z.string().optional(),
  topic: z.string().optional(),
  mode: HomeworkModeSchema.optional(),
  context: z.string().optional(),
});

export const LoginRequestSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const ParentRegisterSchema = z.object({
  firstName: z.string().min(1).max(100),
  lastName: z.string().min(1).max(100),
  email: z.string().email(),
  password: z.string().min(6).max(128),
  mobile: z.string().optional(),
  relationshipToChild: z.string().optional(),
  country: z.string().optional(),
  language: z.string().optional(),
  preferredContact: z.string().optional(),
  agreedToTerms: z.literal(true),
  agreedToPrivacy: z.literal(true),
});
