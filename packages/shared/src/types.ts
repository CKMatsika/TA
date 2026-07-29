// Core domain types shared between desktop, mobile, and backend.

export interface Teacher {
  id: string;
  name: string;
  email: string;
  school?: string;
}

export interface SchoolClass {
  id: string;
  name: string;        // e.g. "Form 3B"
  subject: string;      // e.g. "Mathematics"
  teacherId: string;
  studentIds: string[];
}

export interface Student {
  id: string;
  classId: string;
  name: string;
  attendance: AttendanceRecord[];
  grades: GradeRecord[];
}

export interface AttendanceRecord {
  date: string;    // ISO date
  present: boolean;
}

export interface GradeRecord {
  assessmentId: string;
  score: number;
  maxScore: number;
}

// --- Notebook / source-grounded AI (NotebookLM-style) ---

export interface Notebook {
  id: string;
  title: string;
  classId?: string;
  subject: string;
  sourceIds: string[];
  createdAt: string;
}

export type SourceType = "pdf" | "docx" | "text" | "past_paper" | "syllabus";

export interface Source {
  id: string;
  notebookId: string;
  title: string;
  type: SourceType;
  filePath: string;    // storage path or URL
  addedAt: string;
}

export interface AiQueryRequest {
  notebookId: string;
  question: string;
}

export interface AiCitation {
  sourceId: string;
  sourceTitle: string;
  excerpt: string;   // short excerpt/location, not full reproduction
  page?: number;
}

export interface AiQueryResponse {
  answer: string;
  citations: AiCitation[];
}

export interface GeneratedResource {
  id: string;
  notebookId: string;
  kind: "summary" | "quiz" | "worksheet" | "study_guide" | "audio_overview";
  title: string;
  content: string;
  citations: AiCitation[];
  createdAt: string;
}

// --- Lesson planning ---

export interface LessonPlan {
  id: string;
  classId: string;
  notebookId?: string;
  title: string;
  term: string;
  week: number;
  objectives: string[];
  activities: string[];
  resources: string[];
}

// --- Study aids: auto-generated per lesson, for the child to study at home ---

export type Language = "en" | "sn" | "nd"; // English, Shona, Ndebele

export interface GlossaryTerm {
  term: string;
  definition: string;
}

export interface QuizQuestion {
  question: string;
  options: string[];
  answer: string;
  explanation: string;
}

export interface WorkedExample {
  title: string;
  steps: string[];
}

export interface StudyAidSet {
  id: string;
  lessonId: string;
  language: Language;
  summary: string;             // plain-language, child-level rewrite of the lesson
  glossary: GlossaryTerm[];    // key terms the child will be tested on
  quiz: QuizQuestion[];        // auto-graded practice quiz
  workedExamples: WorkedExample[];
  audioScript: string;         // text meant to be read aloud / fed to TTS
  createdAt: string;
}

export interface GenerateStudyAidsRequest {
  lessonId: string;
  language?: Language;
}

// ── Phase 6 — Home Learning & Parent Portal ─────────────────────────────────

export type UserRole = "PLATFORM_ADMIN" | "SUPER_ADMIN" | "CONTENT_ADMIN" | "SUBJECT_SPECIALIST" | "TEACHER" | "REVIEWER" | "PARENT_GUARDIAN" | "STUDENT" | "SUPPORT_ADMIN";

export type QuizLevel = "BEGINNER" | "INTERMEDIATE" | "ADVANCED";
export type LessonState = "NOT_STARTED" | "AVAILABLE" | "IN_PROGRESS" | "BEGINNER_PASSED" | "INTERMEDIATE_PASSED" | "ADVANCED_PASSED" | "MASTERED" | "LOCKED" | "EXEMPTED";
export type HomeworkMode = "EXPLAIN_CONCEPT" | "GIVE_HINT" | "SHOW_EXAMPLE" | "CHECK_ATTEMPT" | "GUIDING_QUESTIONS" | "REVISE_FIRST";
export type PointSource = "LESSON_COMPLETION" | "BEGINNER_PASS" | "INTERMEDIATE_PASS" | "ADVANCED_PASS" | "FIRST_ATTEMPT_MASTERY" | "IMPROVEMENT" | "FLASHCARD_MASTERY" | "CONSISTENT_STUDY" | "COMPETITION" | "SUBJECT_CHALLENGE" | "REVISION_STREAK" | "ACHIEVEMENT" | "STREAK_BONUS";

export interface Household {
  id: string;
  name?: string;
  country: string;
  language: string;
}

export interface ParentGuardianProfile {
  id: string;
  householdId: string;
  userId: string;
  emailVerified: boolean;
  mobileVerified: boolean;
  children: ParentChildRelationship[];
}

export interface ParentChildRelationship {
  id: string;
  parentProfileId: string;
  studentId: string;
  relationship: string;
  isApproved: boolean;
}

export interface StudentProfile {
  id: string;
  householdId: string;
  userId: string;
  firstName: string;
  lastName: string;
  preferredName?: string;
  username: string;
  academicProfile?: ChildAcademicProfile;
  enrolledSubjects: StudentSubjectEnrolment[];
  lessonProgress: LessonProgression[];
}

export interface ChildAcademicProfile {
  id: string;
  studentId: string;
  curriculum: CurriculumAuthority;
  programme?: CurriculumProgramme;
  level: CurriculumLevel;
  school?: SchoolDirectory;
}

export interface CurriculumAuthority {
  id: string;
  name: string;
  code: string;
}

export interface CurriculumFramework {
  id: string;
  authorityId: string;
  name: string;
  code: string;
}

export interface CurriculumProgramme {
  id: string;
  curriculumId: string;
  name: string;
  code: string;
}

export interface CurriculumLevel {
  id: string;
  curriculumId: string;
  name: string;
  code: string;
  sortOrder: number;
}

export interface SubjectOffering {
  id: string;
  curriculumId: string;
  levelId: string;
  name: string;
  code: string;
  isCompulsory: boolean;
  syllabuses: Syllabus[];
}

export interface Syllabus {
  id: string;
  curriculumId: string;
  name: string;
  code: string;
  description?: string;
}

export interface StudentSubjectEnrolment {
  id: string;
  studentId: string;
  subject: SubjectOffering;
  syllabus?: Syllabus;
}

export interface LessonProgression {
  id: string;
  studentId: string;
  lessonId: string;
  state: LessonState;
  beginnerPassed: boolean;
  intermediatePassed: boolean;
  advancedPassed: boolean;
  mastered: boolean;
  masteryScore?: number;
  startedAt?: string;
  completedAt?: string;
}

export interface SchoolDirectory {
  id: string;
  officialName: string;
  country?: string;
  province?: string;
  district?: string;
  verificationStatus: string;
}

export interface PointTransaction {
  id: string;
  studentId: string;
  points: number;
  source: PointSource;
  description?: string;
  createdAt: string;
}

export interface Streak {
  id: string;
  studentId: string;
  streakType: string;
  count: number;
  startDate: string;
  lastDate: string;
}

export interface Achievement {
  id: string;
  code: string;
  name: string;
  description: string;
  pointReward: number;
}

export interface Badge {
  id: string;
  achievementId: string;
  name: string;
  description: string;
  tier: number;
}

export interface StudentAchievement {
  id: string;
  studentId: string;
  achievement: Achievement;
  badge?: Badge;
  earnedAt: string;
}

export interface HomeworkSession {
  id: string;
  studentId: string;
  question: string;
  mode: HomeworkMode;
  messages: HomeworkMessage[];
  status: string;
}

export interface HomeworkMessage {
  id: string;
  sessionId: string;
  role: string;
  content: string;
  createdAt: string;
}

export interface ParentDashboard {
  household: Household;
  emailVerified: boolean;
  mobileVerified: boolean;
  children: ChildSummary[];
}

export interface ChildSummary {
  id: string;
  firstName: string;
  lastName: string;
  username: string;
  level?: string;
  curriculum?: string;
  subjects: { id: string; name: string }[];
  progress: { totalLessons: number; mastered: number; completionPercent: number };
  streak: { count: number; streakType: string } | null;
}

// ═══════════════════════════════════════════════════════════════════════
// PHASE 7 — AI Teaching Assistant & Adaptive Learning
// ═══════════════════════════════════════════════════════════════════════

export type AiProviderType = "DEEPSEEK" | "OPENAI" | "GEMINI" | "ANTHROPIC" | "GROQ" | "MOCK";
export type AiCapability = "text" | "json" | "chat" | "embeddings" | "vision" | "ocr" | "speech" | "transcription" | "video_script";

export interface AiProviderConfig {
  id: string;
  name: string;
  providerType: AiProviderType;
  isActive: boolean;
  priority: number;
  capabilities: AiCapability[];
}

export interface AiModelConfig {
  id: string;
  providerId: string;
  modelId: string;
  displayName: string;
  capabilities: AiCapability[];
  maxTokens: number;
  costPer1KInput: number;
  costPer1KOutput: number;
  isFallback: boolean;
}

export interface AiChatMessage {
  role: "user" | "assistant" | "system";
  content: string;
  citations?: AiCitation[];
}

export interface AiCitation {
  sourceId: string;
  sourceTitle: string;
  excerpt: string;
  pageNumber?: number;
  section?: string;
  type?: "lesson" | "syllabus" | "upload" | "notebook" | "flashcard";
}

export interface AiUsageInfo {
  inputTokens: number;
  outputTokens: number;
  estimatedCost: number;
  durationMs: number;
  provider: string;
  model: string;
}

export interface AiGenerationRequest {
  messages: AiChatMessage[];
  systemPrompt?: string;
  maxTokens?: number;
  temperature?: number;
  jsonMode?: boolean;
  feature?: string;
  studentId?: string;
  traceId?: string;
}

export interface AiGenerationResponse {
  content: string;
  usage: AiUsageInfo;
  traceId: string;
  citations?: AiCitation[];
}

export type TutorMode =
  | "explain_simply"
  | "explain_detail"
  | "give_example"
  | "similar_example"
  | "ask_questions"
  | "give_hint"
  | "check_attempt"
  | "help_revise"
  | "summarise_topic"
  | "prepare_quiz"
  | "explain_mistake";

export type TutorSource = "lesson" | "notebook" | "homework" | "revision" | "remediation" | "practice" | "subject";

export type ExplanationStyle =
  | "simple"
  | "step_by_step"
  | "visual"
  | "real_life"
  | "zim_example"
  | "formula_first"
  | "story"
  | "practice_first"
  | "audio";

export type DifficultyBand = "FOUNDATION" | "DEVELOPING" | "PROFICIENT" | "ADVANCED" | "CHALLENGE";

export type ExamReadiness = "NOT_ENOUGH_DATA" | "STARTING" | "DEVELOPING" | "ON_TRACK" | "STRONG" | "REVISION_REQUIRED";

export type HomeworkHintLevel = "LEVEL_1_CONCEPT_REMINDER" | "LEVEL_2_DIRECTION" | "LEVEL_3_PARTIAL_STEP" | "LEVEL_4_WORKED_SIMILAR_EXAMPLE" | "LEVEL_5_STRONG_GUIDANCE";

export type WritingStage = "understand" | "brainstorm" | "outline" | "draft" | "feedback" | "revision" | "final_review";

export type QuestionType = "mcq" | "true_false" | "short_answer" | "matching" | "fill_blank" | "calculation" | "explain_reasoning" | "diagram" | "scenario";

export type QualityIssueSeverity = "ERROR" | "WARNING" | "SUGGESTION";
export type QualityIssueCategory =
  | "syllabus_alignment" | "age_appropriateness" | "reading_level" | "duplicate"
  | "missing_example" | "missing_citation" | "question_ambiguity" | "incorrect_answer"
  | "unbalanced_difficulty" | "unsafe_content" | "broken_media" | "missing_transcript" | "unsupported_claim";

export type ModerationCategory =
  | "prompt_injection" | "harmful_content" | "self_harm" | "sexual_content"
  | "violence" | "bullying" | "personal_data" | "unsafe_file" | "academic_integrity" | "abuse";

export type AgeProfile =
  | "grade_3_4" | "grade_5_7" | "form_1_2" | "form_3_4" | "form_5_6"
  | "cambridge_primary" | "cambridge_lower_secondary" | "igcse" | "as_level" | "a_level";

export interface TutorContextData {
  curriculumId?: string;
  curriculumName?: string;
  levelId?: string;
  levelName?: string;
  subjectId?: string;
  subjectName?: string;
  topicId?: string;
  topicName?: string;
  lessonId?: string;
  lessonTitle?: string;
  learningObjectives?: string[];
  studentAge?: number;
  studentGrade?: string;
  studentLevel?: string;
  ageProfile?: AgeProfile;
  explanationStyle?: ExplanationStyle;
  masterySnapshot?: { subjectId: string; score: number; weakTopics: string[] };
  recentQuizScores?: number[];
}

export interface AdaptiveDifficultyInput {
  currentBand: DifficultyBand;
  currentScore: number;
  recentScores: number[];
  hintUsage: number;
  attemptCount: number;
  weakObjectiveIds: string[];
  responseTimeMs?: number;
  recentImprovement?: number;
}

export interface PracticeQuestionRequest {
  subjectId: string;
  topicId?: string;
  objectiveId?: string;
  difficulty: DifficultyBand;
  count?: number;
  questionTypes?: QuestionType[];
}

export interface RevisionPlanRequest {
  studentId: string;
  subjects: string[];
  availableMinutesPerDay: number;
  weakTopics?: string[];
  upcomingAssessments?: { subject: string; date: string }[];
  preferredSessionLength?: number;
}

export interface RevisionPlanDay {
  date: string;
  items: { type: string; subjectId?: string; title: string; durationMinutes: number; priority: number }[];
  totalMinutes: number;
}

export interface ExamReadinessResult {
  readiness: ExamReadiness;
  topicMasteryCoverage: number;
  weakTopicCount: number;
  objectiveCoverage: number;
  supportingReasons: string[];
}

export interface ParentGuidanceRequest {
  studentId: string;
  type: "weekly" | "daily" | "alert" | "positive";
  periodStart?: string;
  periodEnd?: string;
}

export interface ParentGuidanceResult {
  title: string;
  summary: string;
  subjectStrengths: string[];
  topicsNeedingSupport: string[];
  suggestedQuestions: string[];
  homeActivities: string[];
  positiveMessages: string[];
  recommendedStudyMinutes?: number;
  breakRecommended: boolean;
  evidenceSummary: string;
}

export interface CopilotRequest {
  type: "analyse_syllabus" | "extract_objectives" | "suggest_sequence" | "draft_lesson" | "generate_quiz" | "generate_flashcards" | "generate_script" | "check_alignment" | "check_reading_level" | "identify_issues";
  sourceId?: string;
  lessonId?: string;
  subjectId?: string;
  levelId?: string;
}

export interface ContentQualityResult {
  overallRating: "PASS" | "WARN" | "FAIL";
  issues: { severity: QualityIssueSeverity; category: QualityIssueCategory; description: string; suggestion?: string }[];
  checkedAt: string;
}

export interface AiUsageLimitConfig {
  dailyStudentChat: number;
  monthlyHousehold: number;
  fileUploadLimit: number;
  audioGenerationLimit: number;
  adminOverride: boolean;
}

export interface AiFeatureFlag {
  feature: string;
  isEnabled: boolean;
  config?: Record<string, unknown>;
}

// ── Phase 11 — Learning Intelligence Types ────────────────────────

export enum LearningEventType {
  STUDY_SESSION_STARTED = "STUDY_SESSION_STARTED",
  STUDY_SESSION_ENDED = "STUDY_SESSION_ENDED",
  LESSON_STARTED = "LESSON_STARTED",
  LESSON_COMPLETED = "LESSON_COMPLETED",
  LESSON_ABANDONED = "LESSON_ABANDONED",
  VIDEO_STARTED = "VIDEO_STARTED",
  VIDEO_COMPLETED = "VIDEO_COMPLETED",
  TRANSCRIPT_OPENED = "TRANSCRIPT_OPENED",
  SUMMARY_OPENED = "SUMMARY_OPENED",
  MIND_MAP_OPENED = "MIND_MAP_OPENED",
  FLASHCARD_REVIEWED = "FLASHCARD_REVIEWED",
  FLASHCARD_MASTERED = "FLASHCARD_MASTERED",
  QUIZ_STARTED = "QUIZ_STARTED",
  QUIZ_ANSWERED = "QUIZ_ANSWERED",
  QUIZ_COMPLETED = "QUIZ_COMPLETED",
  QUIZ_RETRIED = "QUIZ_RETRIED",
  PRACTICE_STARTED = "PRACTICE_STARTED",
  PRACTICE_COMPLETED = "PRACTICE_COMPLETED",
  TUTOR_QUESTION_ASKED = "TUTOR_QUESTION_ASKED",
  TUTOR_HINT_REQUESTED = "TUTOR_HINT_REQUESTED",
  HOMEWORK_ATTEMPT_SUBMITTED = "HOMEWORK_ATTEMPT_SUBMITTED",
  REVISION_TASK_STARTED = "REVISION_TASK_STARTED",
  REVISION_TASK_COMPLETED = "REVISION_TASK_COMPLETED",
  RECOMMENDATION_VIEWED = "RECOMMENDATION_VIEWED",
  RECOMMENDATION_ACCEPTED = "RECOMMENDATION_ACCEPTED",
  RECOMMENDATION_COMPLETED = "RECOMMENDATION_COMPLETED",
  RECOMMENDATION_DISMISSED = "RECOMMENDATION_DISMISSED",
  ACHIEVEMENT_UNLOCKED = "ACHIEVEMENT_UNLOCKED",
  INTERVENTION_TASK_STARTED = "INTERVENTION_TASK_STARTED",
  INTERVENTION_TASK_COMPLETED = "INTERVENTION_TASK_COMPLETED",
}

export enum MasteryState {
  NOT_STARTED = "NOT_STARTED",
  INTRODUCED = "INTRODUCED",
  DEVELOPING = "DEVELOPING",
  APPROACHING_MASTERY = "APPROACHING_MASTERY",
  MASTERED = "MASTERED",
  AT_RISK_OF_DECAY = "AT_RISK_OF_DECAY",
  NEEDS_RETEACHING = "NEEDS_RETEACHING",
  INSUFFICIENT_EVIDENCE = "INSUFFICIENT_EVIDENCE",
}

export enum MasteryEvidenceType {
  OFFICIAL_ASSESSMENT = "official_assessment",
  PRACTICE = "practice",
  QUIZ = "quiz",
  REVISION = "revision",
  AI_ASSISTED = "ai_assisted",
  SELF_REPORTED = "self_reported",
}

export enum RecommendationType {
  CONTINUE_LESSON = "CONTINUE_LESSON",
  REVIEW_PREREQUISITE = "REVIEW_PREREQUISITE",
  RETRY_QUIZ = "RETRY_QUIZ",
  STUDY_WORKED_EXAMPLE = "STUDY_WORKED_EXAMPLE",
  REVIEW_FLASHCARDS = "REVIEW_FLASHCARDS",
  COMPLETE_TARGETED_PRACTICE = "COMPLETE_TARGETED_PRACTICE",
  ASK_AI_TUTOR = "ASK_AI_TUTOR",
  COMPLETE_HOMEWORK_ATTEMPT = "COMPLETE_HOMEWORK_ATTEMPT",
  FOLLOW_CATCH_UP_PLAN = "FOLLOW_CATCH_UP_PLAN",
  TAKE_STUDY_BREAK = "TAKE_STUDY_BREAK",
  MAINTAIN_CURRENT_PACE = "MAINTAIN_CURRENT_PACE",
  BEGIN_EXAM_REVISION = "BEGIN_EXAM_REVISION",
  REQUEST_PARENT_SUPPORT = "REQUEST_PARENT_SUPPORT",
  REVIEW_MISCONCEPTION = "REVIEW_MISCONCEPTION",
  REVISIT_LESSON_SUMMARY = "REVISIT_LESSON_SUMMARY",
  COMPLETE_INTERVENTION_TASK = "COMPLETE_INTERVENTION_TASK",
  REPORT_CONTENT_PROBLEM = "REPORT_CONTENT_PROBLEM",
}

export enum RecommendationPriority {
  LOW = "LOW",
  MEDIUM = "MEDIUM",
  HIGH = "HIGH",
  URGENT = "URGENT",
}

export enum RecommendationStatus {
  GENERATED = "GENERATED",
  VIEWED = "VIEWED",
  ACCEPTED = "ACCEPTED",
  POSTPONED = "POSTPONED",
  COMPLETED = "COMPLETED",
  DISMISSED = "DISMISSED",
  EXPIRED = "EXPIRED",
}

export enum WeakTopicCause {
  KNOWLEDGE_GAP = "KNOWLEDGE_GAP",
  PREREQUISITE_GAP = "PREREQUISITE_GAP",
  COMMON_MISCONCEPTION = "COMMON_MISCONCEPTION",
  CARELESS_ERROR_PATTERN = "CARELESS_ERROR_PATTERN",
  READING_OR_LANGUAGE_DIFFICULTY = "READING_OR_LANGUAGE_DIFFICULTY",
  LOW_ENGAGEMENT = "LOW_ENGAGEMENT",
  INSUFFICIENT_EVIDENCE = "INSUFFICIENT_EVIDENCE",
  POSSIBLE_CONTENT_PROBLEM = "POSSIBLE_CONTENT_PROBLEM",
}

export enum EducationalRiskType {
  FALLING_BEHIND_PLAN = "FALLING_BEHIND_PLAN",
  MASTERY_DECAY = "MASTERY_DECAY",
  REPEATED_TOPIC_DIFFICULTY = "REPEATED_TOPIC_DIFFICULTY",
  LOW_STUDY_CONSISTENCY = "LOW_STUDY_CONSISTENCY",
  EXCESSIVE_SKIPPED_ACTIVITIES = "EXCESSIVE_SKIPPED_ACTIVITIES",
  ENGAGEMENT_DECLINE = "ENGAGEMENT_DECLINE",
  EXAM_READINESS_DECLINE = "EXAM_READINESS_DECLINE",
  PROLONGED_INACTIVITY = "PROLONGED_INACTIVITY",
  INCOMPLETE_REVISION_PLAN = "INCOMPLETE_REVISION_PLAN",
  UNRESOLVED_MISCONCEPTION = "UNRESOLVED_MISCONCEPTION",
  EXCESSIVE_AI_DEPENDENCY = "EXCESSIVE_AI_DEPENDENCY",
  INTERVENTION_NOT_PROGRESSING = "INTERVENTION_NOT_PROGRESSING",
}

export enum EducationalRiskLevel {
  INFORMATIONAL = "INFORMATIONAL",
  LOW = "LOW",
  MODERATE = "MODERATE",
  HIGH = "HIGH",
}

export enum InterventionPlanType {
  WEAK_TOPIC_RECOVERY = "WEAK_TOPIC_RECOVERY",
  PREREQUISITE_RECOVERY = "PREREQUISITE_RECOVERY",
  MISSED_LEARNING_CATCH_UP = "MISSED_LEARNING_CATCH_UP",
  EXAM_PREPARATION = "EXAM_PREPARATION",
  MASTERY_MAINTENANCE = "MASTERY_MAINTENANCE",
  LOW_ENGAGEMENT_RECOVERY = "LOW_ENGAGEMENT_RECOVERY",
  HOLIDAY_REVISION = "HOLIDAY_REVISION",
  CONFIDENCE_REBUILDING = "CONFIDENCE_REBUILDING",
  READING_SUPPORT = "READING_SUPPORT",
  AI_DEPENDENCY_REDUCTION = "AI_DEPENDENCY_REDUCTION",
}

export enum InterventionPlanStatus {
  PROPOSED = "PROPOSED",
  AWAITING_PARENT_APPROVAL = "AWAITING_PARENT_APPROVAL",
  APPROVED = "APPROVED",
  ACTIVE = "ACTIVE",
  PAUSED = "PAUSED",
  COMPLETED = "COMPLETED",
  DISMISSED = "DISMISSED",
  EXPIRED = "EXPIRED",
}

export enum InterventionTaskStatus {
  PENDING = "PENDING",
  IN_PROGRESS = "IN_PROGRESS",
  COMPLETED = "COMPLETED",
  SKIPPED = "SKIPPED",
  EXPIRED = "EXPIRED",
}

export enum ParentReportType {
  WEEKLY_SUMMARY = "WEEKLY_SUMMARY",
  MONTHLY_PROGRESS = "MONTHLY_PROGRESS",
  SUBJECT_PROGRESS = "SUBJECT_PROGRESS",
  REVISION_PROGRESS = "REVISION_PROGRESS",
  EXAM_READINESS = "EXAM_READINESS",
  ACHIEVEMENT_REPORT = "ACHIEVEMENT_REPORT",
  INTERVENTION_HISTORY = "INTERVENTION_HISTORY",
}

export enum NotificationChannel {
  IN_APP = "in_app",
  EMAIL = "email",
  SMS = "sms",
}

export enum DeliveryStatus {
  PENDING = "PENDING",
  SENT = "SENT",
  DELIVERED = "DELIVERED",
  FAILED = "FAILED",
  READ = "READ",
}

export enum AnalyticsJobStatus {
  PENDING = "PENDING",
  RUNNING = "RUNNING",
  COMPLETED = "COMPLETED",
  FAILED = "FAILED",
  RETRYING = "RETRYING",
}

export enum ConfidenceLevel {
  VERY_LOW = "VERY_LOW",
  LOW = "LOW",
  MODERATE = "MODERATE",
  HIGH = "HIGH",
  VERY_HIGH = "VERY_HIGH",
}

// ── Interfaces ─────────────────────────────────────────────────────

export interface LearningEvent {
  id: string;
  studentId: string;
  householdId?: string;
  curriculumId?: string;
  programmeId?: string;
  levelId?: string;
  subjectId?: string;
  unitId?: string;
  topicId?: string;
  lessonId?: string;
  objectiveId?: string;
  eventType: string;
  activityType?: string;
  timestamp: string;
  durationSeconds?: number;
  score?: number;
  attemptNumber?: number;
  difficulty?: string;
  source?: string;
  deviceType?: string;
  networkMode?: string;
  idempotencyKey?: string;
  metadata?: any;
  isValidated: boolean;
  serverTimestamp: string;
}

export interface CreateLearningEventRequest {
  studentId: string;
  householdId?: string;
  curriculumId?: string;
  programmeId?: string;
  levelId?: string;
  subjectId?: string;
  unitId?: string;
  topicId?: string;
  lessonId?: string;
  objectiveId?: string;
  eventType: string;
  activityType?: string;
  timestamp?: string;
  durationSeconds?: number;
  score?: number;
  attemptNumber?: number;
  difficulty?: string;
  source?: string;
  deviceType?: string;
  networkMode?: string;
  idempotencyKey: string;
  metadata?: any;
  isOfflineSync?: boolean;
}

export interface MasteryEvidenceSummary {
  studentId: string;
  objectiveId: string;
  currentState: string;
  masteryScore: number;
  confidenceScore: number;
  evidenceCount: number;
  independentEvidence: number;
  aiAssistedEvidence: number;
  officialEvidence: number;
  lastDemonstratedAt?: string;
  nextReviewAt?: string;
  stateChangeReason?: string;
}

export interface ExplainableRecommendation {
  id: string;
  studentId: string;
  recommendationType: string;
  priority: string;
  status: string;
  title: string;
  description?: string;
  evidenceSummary?: string;
  evidence: any[];
  subjectId?: string;
  topicId?: string;
  objectiveId?: string;
  estimatedMinutes?: number;
  expectedOutcome?: string;
  alternativeAction?: string;
  helpfulRating?: number;
  outcomeScore?: number;
  generatedAt: string;
}

export interface EducationalRiskSignal {
  id: string;
  studentId: string;
  type: string;
  level: string;
  evidence: any[];
  subjectId?: string;
  topicId?: string;
  confidence: number;
  recommendedAction?: string;
  generatedAt: string;
  expiresAt?: string;
  isResolved: boolean;
}

export interface InterventionPlan {
  id: string;
  studentId: string;
  planType: string;
  objective: string;
  status: string;
  startDate?: string;
  reviewDate?: string;
  expectedCompletionDate?: string;
  estimatedDailyMinutes?: number;
  expectedOutcome?: string;
  parentApprovalStatus?: string;
  progressPercentage: number;
  tasks: InterventionTask[];
}

export interface InterventionTask {
  id: string;
  planId: string;
  taskType: string;
  order: number;
  subjectId?: string;
  topicId?: string;
  estimatedDuration?: number;
  status: string;
  dueDate?: string;
  attemptCount: number;
}

export interface ParentLearningReport {
  id: string;
  studentId: string;
  reportType: string;
  periodStart: string;
  periodEnd: string;
  summary?: string;
  strengths: string[];
  supportPriorities: string[];
  parentActions: string[];
}

export interface LearningInsightSnapshot {
  weeklyProgress: any;
  improvedTopics: string[];
  currentStrengths: string[];
  priorityAreas: string[];
  masteryProgress: any[];
  revisionDue: number;
  studyConsistency?: number;
  nextBestAction: any;
}

export interface CohortMetric {
  dimension: string;
  dimensionValue: string;
  periodStart: string;
  periodEnd: string;
  metricType: string;
  metricValue: number;
  sampleSize: number;
  isSuppressed: boolean;
}

export interface AnalyticsJob {
  id: string;
  jobType: string;
  status: string;
  progress: number;
  errorMessage?: string;
  retryCount: number;
  createdAt: string;
}

export interface NotificationPreference {
  id: string;
  userId: string;
  category: string;
  channel: string;
  isEnabled: boolean;
  quietHoursStart?: string;
  quietHoursEnd?: string;
}
