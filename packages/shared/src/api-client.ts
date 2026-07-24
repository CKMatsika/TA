import type {
  AiQueryRequest,
  AiQueryResponse,
  Notebook,
  SchoolClass,
  LessonPlan,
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

  askNotebook(payload: AiQueryRequest) {
    return this.request<AiQueryResponse>("/api/v1/ai/query", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  }
}
