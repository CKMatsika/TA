import type {
  AiProviderType,
  AiCapability,
  AiUsageInfo,
  AiGenerationRequest,
  AiGenerationResponse,
  AiChatMessage,
  AgeProfile,
  ExplanationStyle,
} from "@teacher-assistant/shared";

export type ProviderName = "deepseek" | "openai" | "gemini" | "anthropic" | "groq" | "mock";

export const ALL_PROVIDER_NAMES: ProviderName[] = [
  "deepseek",
  "openai",
  "gemini",
  "anthropic",
  "groq",
  "mock",
];

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface ChatCompletionOptions {
  temperature?: number;
  maxTokens?: number;
  jsonMode?: boolean;
}

export interface AiProviderConfig {
  apiKey?: string;
  baseUrl?: string;
  model?: string;
}

export interface AiProviderResponse {
  content: string;
  usage: {
    inputTokens: number;
    outputTokens: number;
  };
  model: string;
}

export interface AiProvider {
  chat(messages: ChatMessage[], options?: ChatCompletionOptions): Promise<AiProviderResponse>;
  getEmbedding(text: string): Promise<number[]>;
  name: string;
}

export enum AiErrorCode {
  RATE_LIMITED = "RATE_LIMITED",
  TIMEOUT = "TIMEOUT",
  AUTH_ERROR = "AUTH_ERROR",
  INVALID_REQUEST = "INVALID_REQUEST",
  OVERLOADED = "OVERLOADED",
  CONTENT_FILTERED = "CONTENT_FILTERED",
  CONTEXT_TOO_LONG = "CONTEXT_TOO_LONG",
  PROVIDER_UNAVAILABLE = "PROVIDER_UNAVAILABLE",
  UNKNOWN = "UNKNOWN",
}

export class AiProviderError extends Error {
  constructor(
    message: string,
    public code: AiErrorCode,
    public provider: string,
    public retryable: boolean,
    public originalError?: unknown
  ) {
    super(message);
    this.name = "AiProviderError";
  }
}

export interface RateLimitConfig {
  requestsPerMinute: number;
  requestsPerDay: number;
  tokensPerMinute: number;
}

export const DEFAULT_RATE_LIMITS: Record<string, RateLimitConfig> = {
  deepseek: { requestsPerMinute: 30, requestsPerDay: 5000, tokensPerMinute: 100000 },
  openai: { requestsPerMinute: 60, requestsPerDay: 10000, tokensPerMinute: 200000 },
  gemini: { requestsPerMinute: 60, requestsPerDay: 10000, tokensPerMinute: 200000 },
  anthropic: { requestsPerMinute: 50, requestsPerDay: 5000, tokensPerMinute: 150000 },
  groq: { requestsPerMinute: 30, requestsPerDay: 3000, tokensPerMinute: 50000 },
  mock: { requestsPerMinute: 1000, requestsPerDay: 100000, tokensPerMinute: 999999 },
};

export interface RetryConfig {
  maxRetries: number;
  baseDelayMs: number;
  maxDelayMs: number;
}

export const DEFAULT_RETRY_CONFIG: RetryConfig = {
  maxRetries: 3,
  baseDelayMs: 1000,
  maxDelayMs: 10000,
};

export const TIMEOUT_MS = 60000;

export interface SafeLogEntry {
  timestamp: string;
  provider: string;
  model: string;
  feature?: string;
  studentId?: string;
  traceId: string;
  inputTokens: number;
  outputTokens: number;
  durationMs: number;
  success: boolean;
  errorCode?: string;
}

export interface TutorSystemPromptContext {
  curriculumName?: string;
  levelName?: string;
  subjectName?: string;
  topicName?: string;
  lessonTitle?: string;
  learningObjectives?: string[];
  studentAge?: number;
  studentGrade?: string;
  ageProfile?: AgeProfile;
  explanationStyle?: ExplanationStyle;
  masteryData?: string;
  recentTopics?: string[];
  weakObjectives?: string[];
  preferredLanguage?: string;
}

export { AiChatMessage, AiGenerationRequest, AiGenerationResponse, AiUsageInfo, AiProviderType, AiCapability };
