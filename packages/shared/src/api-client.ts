import type {
  AiQueryRequest,
  AiQueryResponse,
  Notebook,
  SchoolClass,
  LessonPlan,
  StudyAidSet,
  GenerateStudyAidsRequest,
  AiGenerationRequest,
  AiGenerationResponse,
  TutorMode,
  TutorSource,
  ExplanationStyle,
  DifficultyBand,
  QuestionType,
  WritingStage,
} from "./types";

export interface ApiClientOptions {
  baseUrl: string;
  token?: string;
}

export class ApiClient {
  private baseUrl: string;
  private token?: string;

  constructor(options: ApiClientOptions) {
    this.baseUrl = options.baseUrl.replace(/\/$/, "");
    this.token = options.token;
  }

  setToken(token?: string) { this.token = token; }

  private async request<T>(path: string, init?: RequestInit): Promise<T> {
    const res = await fetch(`${this.baseUrl}${path}`, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        ...(this.token ? { Authorization: `Bearer ${this.token}` } : {}),
        ...(init?.headers ?? {}),
      },
    });
    if (!res.ok) throw new Error(`API error ${res.status}: ${await res.text()}`);
    return res.json() as Promise<T>;
  }

  // ── Pre-Phase 7 ──

  getClasses() { return this.request<SchoolClass[]>("/api/v1/classes"); }
  getNotebooks(classId?: string) {
    const qs = classId ? `?classId=${encodeURIComponent(classId)}` : "";
    return this.request<Notebook[]>(`/api/v1/notebooks${qs}`);
  }
  getLessons(classId: string) {
    return this.request<LessonPlan[]>(`/api/v1/lessons?classId=${encodeURIComponent(classId)}`);
  }
  createLesson(payload: Omit<LessonPlan, "id">) {
    return this.request<LessonPlan>("/api/v1/lessons", { method: "POST", body: JSON.stringify(payload) });
  }
  askNotebook(payload: AiQueryRequest) {
    return this.request<AiQueryResponse>("/api/v1/ai/query", { method: "POST", body: JSON.stringify(payload) });
  }
  generateStudyAids(payload: GenerateStudyAidsRequest) {
    return this.request<StudyAidSet>(`/api/v1/lessons/${encodeURIComponent(payload.lessonId)}/study-aids`, {
      method: "POST", body: JSON.stringify({ language: payload.language ?? "en" }),
    });
  }
  getStudyAids(lessonId: string) {
    return this.request<StudyAidSet[]>(`/api/v1/lessons/${encodeURIComponent(lessonId)}/study-aids`);
  }

  // ── Phase 7: AI Tutor ──

  createTutorConversation(payload: { studentId: string; source: TutorSource; mode?: TutorMode; explanationStyle?: ExplanationStyle; sourceId?: string; subjectId?: string; title?: string }) {
    return this.request<any>("/api/v1/ai-tutor/tutor", { method: "POST", body: JSON.stringify(payload) });
  }

  sendTutorMessage(conversationId: string, content: string, mode?: TutorMode) {
    return this.request<{ response: string; usage?: any; mode?: string }>(`/api/v1/ai-tutor/tutor/${conversationId}/chat`, {
      method: "POST", body: JSON.stringify({ content, mode }),
    });
  }

  getTutorConversations(studentId: string) {
    return this.request<any[]>(`/api/v1/ai-tutor/tutor?studentId=${encodeURIComponent(studentId)}`);
  }

  getTutorMessages(conversationId: string) {
    return this.request<any[]>(`/api/v1/ai-tutor/tutor/${conversationId}/messages`);
  }

  // ── Phase 7: Practice Questions ──

  generatePracticeQuestions(payload: { studentId: string; subject: string; topics: string[]; count?: number; difficulty?: DifficultyBand }) {
    return this.request<{ questions: any[] }>("/api/v1/ai-tutor/practice/generate", {
      method: "POST", body: JSON.stringify(payload),
    });
  }

  recordPracticeAttempt(payload: { questionId: string; studentId: string; studentAnswer: string; isCorrect: boolean; hintsUsed?: number; responseTimeMs?: number }) {
    return this.request<any>("/api/v1/ai-tutor/practice/attempt", {
      method: "POST", body: JSON.stringify(payload),
    });
  }

  // ── Phase 7: Revision Planner ──

  createRevisionPlan(payload: { studentId: string; subject: string; topic: string; targetDate: string }) {
    return this.request<any>("/api/v1/ai-tutor/revision/plan", { method: "POST", body: JSON.stringify(payload) });
  }

  getRevisionPlans(studentId: string) {
    return this.request<any[]>(`/api/v1/ai-tutor/revision/plans?studentId=${encodeURIComponent(studentId)}`);
  }

  assessExamReadiness(payload: { studentId: string; subject: string }) {
    return this.request<any>("/api/v1/ai-tutor/exam-readiness", { method: "POST", body: JSON.stringify(payload) });
  }

  // ── Phase 7: Writing Support ──

  createWritingSession(payload: { studentId: string; title: string; prompt?: string }) {
    return this.request<any>("/api/v1/ai-tutor/writing", { method: "POST", body: JSON.stringify(payload) });
  }

  getWritingSessions(studentId: string) {
    return this.request<any[]>(`/api/v1/ai-tutor/writing?studentId=${encodeURIComponent(studentId)}`);
  }

  saveDraft(sessionId: string, payload: { content: string; changesFromPrevious?: string }) {
    return this.request<any>(`/api/v1/ai-tutor/writing/${sessionId}/draft`, {
      method: "POST", body: JSON.stringify(payload),
    });
  }

  requestWritingFeedback(sessionId: string, content?: string) {
    return this.request<{ feedback: string; suggestions?: string[] }>(`/api/v1/ai-tutor/writing/${sessionId}/feedback`, {
      method: "POST", body: JSON.stringify({ content }),
    });
  }

  updateWritingStage(sessionId: string, stage: WritingStage) {
    return this.request<any>(`/api/v1/ai-tutor/writing/${sessionId}/stage`, {
      method: "PATCH", body: JSON.stringify({ stage }),
    });
  }

  // ── Phase 7: Socratic Homework Support ──

  sendHomeworkMessage(payload: { studentId: string; question: string; subject?: string; mode?: string; homeworkSessionId?: string }) {
    return this.request<any>("/api/v1/ai-tutor/homework/chat", { method: "POST", body: JSON.stringify(payload) });
  }

  requestHomeworkHint(payload: { studentId: string; question: string; level?: number; context?: string }) {
    return this.request<{ hint: string; level: number; nextLevelAvailable: boolean }>("/api/v1/ai-tutor/homework/hint", {
      method: "POST", body: JSON.stringify(payload),
    });
  }

  checkHomeworkAttempt(payload: { studentId: string; question: string; studentAnswer: string; context?: string }) {
    return this.request<{ isCorrect: boolean; feedback: string; correctAnswer?: string }>("/api/v1/ai-tutor/homework/check", {
      method: "POST", body: JSON.stringify(payload),
    });
  }

  // ── Phase 7: Subject Specialist Copilot ──

  runCopilot(payload: { type: string; sourceId?: string; lessonId?: string; subjectId?: string; levelId?: string }) {
    return this.request<{ result: any; action: string }>("/api/v1/ai-tutor/copilot", {
      method: "POST", body: JSON.stringify(payload),
    });
  }

  // ── Phase 7: Content Quality & Moderation ──

  checkContentQuality(content: string) {
    return this.request<any>("/api/v1/ai-tutor/quality", { method: "POST", body: JSON.stringify({ content }) });
  }

  moderateContent(payload: { content: string; source: string; studentId?: string }) {
    return this.request<any>("/api/v1/ai-tutor/moderation", { method: "POST", body: JSON.stringify(payload) });
  }

  // ── Phase 7: Parent Guidance ──

  generateParentGuidance(payload: { studentId: string; type: "weekly" | "daily" | "alert" | "positive" }) {
    return this.request<any>("/api/v1/ai-tutor/parent-guidance", { method: "POST", body: JSON.stringify(payload) });
  }

  getParentGuidanceReports(studentId: string) {
    return this.request<any[]>(`/api/v1/ai-tutor/parent-guidance?studentId=${encodeURIComponent(studentId)}`);
  }

  // ── Phase 7: Feature Flags ──

  getFeatureFlags() {
    return this.request<any[]>("/api/v1/ai-tutor/flags");
  }

  // ── Phase 7: AI Services ──

  listProviders() { return this.request<any[]>("/api/v1/ai-services/providers"); }
  listModels(providerId?: string) {
    const qs = providerId ? `?providerId=${encodeURIComponent(providerId)}` : "";
    return this.request<any[]>(`/api/v1/ai-services/models${qs}`);
  }
  getUsageLimits() { return this.request<any[]>("/api/v1/ai-services/usage/limits"); }
  checkUsageLimit(payload: { studentId?: string; feature: string; inputTokens: number; outputTokens: number }) {
    return this.request<any>("/api/v1/ai-services/usage/check", { method: "POST", body: JSON.stringify(payload) });
  }
  getUsageRecords(studentId?: string) {
    const qs = studentId ? `?studentId=${encodeURIComponent(studentId)}` : "";
    return this.request<any[]>(`/api/v1/ai-services/usage/records${qs}`);
  }
  getRequestLogs(studentId?: string) {
    const qs = studentId ? `?studentId=${encodeURIComponent(studentId)}` : "";
    return this.request<any[]>(`/api/v1/ai-services/requests${qs}`);
  }
  getStudentSummaries(studentId: string) {
    return this.request<any[]>(`/api/v1/ai-services/summaries?studentId=${encodeURIComponent(studentId)}`);
  }
  getRemediationPlans(studentId: string) {
    return this.request<any[]>(`/api/v1/ai-services/remediation?studentId=${encodeURIComponent(studentId)}`);
  }
}
