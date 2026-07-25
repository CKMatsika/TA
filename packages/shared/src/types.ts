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
