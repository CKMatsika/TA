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
