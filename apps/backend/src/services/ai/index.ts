export {
  ProviderRegistry,
  defaultRegistry,
} from "./provider-registry.js";

export {
  MockProvider,
} from "./mock-provider.js";

export {
  recordAiUsage,
  getDailyUsage,
  getStudentUsageSummary,
} from "./usage-tracker.js";

export {
  RateLimiter,
  defaultRateLimiter,
} from "./rate-limiter.js";

export {
  AiErrorCode,
  AiProviderError,
  DEFAULT_RATE_LIMITS,
  DEFAULT_RETRY_CONFIG,
  TIMEOUT_MS,
  ALL_PROVIDER_NAMES,
} from "./types.js";

export type {
  AiProvider,
  AiProviderConfig,
  AiProviderResponse,
  ChatMessage,
  ChatCompletionOptions,
  SafeLogEntry,
  RateLimitConfig,
  RetryConfig,
  TutorSystemPromptContext,
  ProviderName,
} from "./types.js";
