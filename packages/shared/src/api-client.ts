import type {
  AiQueryRequest,
  AiQueryResponse,
  Notebook,
  SchoolClass,
  LessonPlan,
  StudyAidSet,
  GenerateStudyAidsRequest,
} from "./types";

export interface ApiClientOptions {
  baseUrl: string; // e.g. "http://localhost:4000"
  token?: string;
}

// A thin fetch wrapper shared by the desktop and mobile apps, so both
// talk to the backend the same way.
export class ApiClient {
  private baseUrl: string;
  private token?: string;

  constructor(options: ApiClientOptions) {
    this.baseUrl = options.baseUrl.replace(/\/$/, "");
    this.token = options.token;
  }

  private async request<T>(path: string, init?: RequestInit): Promise<T> {
    const res = await fetch(`${this.baseUrl}${path}`, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        ...(this.token ? { Authorization: `Bearer ${this.token}` } : {}),
        ...(init?.headers ?? {}),
      },
    });
    if (!res.ok) {
      throw new Error(`API error ${res.status}: ${await res.text()}`);
    }
    return res.json() as Promise<T>;
  }

  getClasses() {
    return this.request<SchoolClass[]>("/api/v1/classes");
  }

  getNotebooks(classId?: string) {
    const qs = classId ? `?classId=${encodeURIComponent(classId)}` : "";
    return this.request<Notebook[]>(`/api/v1/notebooks${qs}`);
  }

  getLessons(classId: string) {
    return this.request<LessonPlan[]>(
      `/api/v1/lessons?classId=${encodeURIComponent(classId)}`
    );
  }

  createLesson(payload: Omit<LessonPlan, "id">) {
    return this.request<LessonPlan>("/api/v1/lessons", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  }

  askNotebook(payload: AiQueryRequest) {
    return this.request<AiQueryResponse>("/api/v1/ai/query", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  }

  // Auto-generate a study-aid set (summary, glossary, quiz, worked examples,
  // audio script) for a lesson, for the child to use when studying at home.
  generateStudyAids(payload: GenerateStudyAidsRequest) {
    return this.request<StudyAidSet>(
      `/api/v1/lessons/${encodeURIComponent(payload.lessonId)}/study-aids`,
      {
        method: "POST",
        body: JSON.stringify({ language: payload.language ?? "en" }),
      }
    );
  }

  getStudyAids(lessonId: string) {
    return this.request<StudyAidSet[]>(
      `/api/v1/lessons/${encodeURIComponent(lessonId)}/study-aids`
    );
  }
}
