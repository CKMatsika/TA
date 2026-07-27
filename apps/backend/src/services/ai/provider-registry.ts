import { v4 as uuid } from "uuid";
import type {
  AiProvider,
  AiProviderConfig,
  AiProviderResponse,
  ChatMessage,
  ChatCompletionOptions,
  SafeLogEntry,
  RetryConfig,
} from "./types.js";
import { AiErrorCode, AiProviderError, DEFAULT_RETRY_CONFIG, TIMEOUT_MS } from "./types.js";
import { defaultRateLimiter } from "./rate-limiter.js";
import { recordAiUsage } from "./usage-tracker.js";
import { MockProvider } from "./mock-provider.js";

function classifyError(err: unknown, provider: string): AiProviderError {
  const msg = String(err instanceof Error ? err.message : err).toLowerCase();
  if (msg.includes("rate limit") || msg.includes("429") || msg.includes("too many requests")) {
    return new AiProviderError(msg, AiErrorCode.RATE_LIMITED, provider, true, err);
  }
  if (msg.includes("timeout") || msg.includes("timed out")) {
    return new AiProviderError(msg, AiErrorCode.TIMEOUT, provider, true, err);
  }
  if (msg.includes("auth") || msg.includes("api key") || msg.includes("401") || msg.includes("403")) {
    return new AiProviderError(msg, AiErrorCode.AUTH_ERROR, provider, false, err);
  }
  if (msg.includes("overloaded") || msg.includes("503") || msg.includes("502")) {
    return new AiProviderError(msg, AiErrorCode.OVERLOADED, provider, true, err);
  }
  if (msg.includes("content_filter") || msg.includes("safety")) {
    return new AiProviderError(msg, AiErrorCode.CONTENT_FILTERED, provider, false, err);
  }
  if (msg.includes("context_length") || msg.includes("too long") || msg.includes("max_tokens")) {
    return new AiProviderError(msg, AiErrorCode.CONTEXT_TOO_LONG, provider, false, err);
  }
  if (msg.includes("bad request") || msg.includes("400")) {
    return new AiProviderError(msg, AiErrorCode.INVALID_REQUEST, provider, false, err);
  }
  return new AiProviderError(msg, AiErrorCode.UNKNOWN, provider, false, err);
}

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

async function withTimeout<T>(promise: Promise<T>, ms = TIMEOUT_MS): Promise<T> {
  const timer = new Promise<never>((_, reject) =>
    setTimeout(() => reject(new Error(`Request timed out after ${ms}ms`)), ms)
  );
  return Promise.race([promise, timer]);
}

function estimateTokenCount(content: string): number {
  return Math.ceil(content.length / 4);
}

function fetchChatCompletion(
  baseUrl: string,
  apiKey: string,
  model: string,
  messages: ChatMessage[],
  options?: ChatCompletionOptions
): Promise<Response> {
  return fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      model,
      messages,
      temperature: options?.temperature ?? 0.2,
      max_tokens: options?.maxTokens,
      ...(options?.jsonMode ? { response_format: { type: "json_object" } } : {}),
    }),
  });
}

// ─── Provider implementations ──────────────────────────────────────────

class DeepSeekProvider implements AiProvider {
  name = "deepseek";
  private apiKey: string;
  private baseUrl: string;
  private model: string;
  constructor(config: AiProviderConfig) {
    this.apiKey = config.apiKey ?? process.env.DEEPSEEK_API_KEY ?? "";
    this.baseUrl = config.baseUrl ?? "https://api.deepseek.com";
    this.model = config.model ?? "deepseek-chat";
  }
  async chat(messages: ChatMessage[], options?: ChatCompletionOptions): Promise<AiProviderResponse> {
    const res = await fetchChatCompletion(this.baseUrl, this.apiKey, this.model, messages, options);
    if (!res.ok) throw new Error(await res.text());
    const data = await res.json();
    return {
      content: data?.choices?.[0]?.message?.content ?? "No response",
      usage: { inputTokens: data?.usage?.prompt_tokens ?? estimateTokenCount(messages.map(m => m.content).join(" ")), outputTokens: data?.usage?.completion_tokens ?? 0 },
      model: this.model,
    };
  }
  async getEmbedding(text: string): Promise<number[]> {
    const res = await fetch(`${this.baseUrl}/embeddings`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${this.apiKey}` },
      body: JSON.stringify({ model: "deepseek-embedding", input: text }),
    });
    if (!res.ok) throw new Error(`Embedding error: ${await res.text()}`);
    const data = await res.json();
    return data?.data?.[0]?.embedding ?? [];
  }
}

class OpenAIProvider implements AiProvider {
  name = "openai";
  private apiKey: string;
  private baseUrl: string;
  private model: string;
  constructor(config: AiProviderConfig) {
    this.apiKey = config.apiKey ?? process.env.OPENAI_API_KEY ?? "";
    this.baseUrl = config.baseUrl ?? "https://api.openai.com/v1";
    this.model = config.model ?? "gpt-4o-mini";
  }
  async chat(messages: ChatMessage[], options?: ChatCompletionOptions): Promise<AiProviderResponse> {
    const res = await fetchChatCompletion(this.baseUrl, this.apiKey, this.model, messages, options);
    if (!res.ok) throw new Error(await res.text());
    const data = await res.json();
    return {
      content: data?.choices?.[0]?.message?.content ?? "No response",
      usage: { inputTokens: data?.usage?.prompt_tokens ?? estimateTokenCount(messages.map(m => m.content).join(" ")), outputTokens: data?.usage?.completion_tokens ?? 0 },
      model: this.model,
    };
  }
  async getEmbedding(text: string): Promise<number[]> {
    const res = await fetch(`${this.baseUrl}/embeddings`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${this.apiKey}` },
      body: JSON.stringify({ model: "text-embedding-3-small", input: text }),
    });
    if (!res.ok) throw new Error(`Embedding error: ${await res.text()}`);
    const data = await res.json();
    return data?.data?.[0]?.embedding ?? [];
  }
}

class GeminiProvider implements AiProvider {
  name = "gemini";
  private apiKey: string;
  private baseUrl: string;
  private model: string;
  constructor(config: AiProviderConfig) {
    this.apiKey = config.apiKey ?? process.env.GEMINI_API_KEY ?? "";
    this.baseUrl = config.baseUrl ?? "https://generativelanguage.googleapis.com/v1beta";
    this.model = config.model ?? "gemini-2.0-flash";
  }
  async chat(messages: ChatMessage[], options?: ChatCompletionOptions): Promise<AiProviderResponse> {
    const contents = messages.map((m) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.content }],
    }));
    const url = `${this.baseUrl}/models/${this.model}:generateContent?key=${this.apiKey}`;
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ contents, generationConfig: { temperature: options?.temperature ?? 0.2 } }),
    });
    if (!res.ok) throw new Error(await res.text());
    const data = await res.json();
    return {
      content: data?.candidates?.[0]?.content?.parts?.[0]?.text ?? "No response",
      usage: { inputTokens: data?.usageMetadata?.promptTokenCount ?? estimateTokenCount(messages.map(m => m.content).join(" ")), outputTokens: data?.usageMetadata?.candidatesTokenCount ?? 0 },
      model: this.model,
    };
  }
  async getEmbedding(text: string): Promise<number[]> {
    const url = `${this.baseUrl}/models/text-embedding-004:embedContent?key=${this.apiKey}`;
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ model: "models/text-embedding-004", content: { parts: [{ text }] } }),
    });
    if (!res.ok) throw new Error(`Embedding error: ${await res.text()}`);
    const data = await res.json();
    return data?.embedding?.values ?? [];
  }
}

class AnthropicProvider implements AiProvider {
  name = "anthropic";
  private apiKey: string;
  private baseUrl: string;
  private model: string;
  constructor(config: AiProviderConfig) {
    this.apiKey = config.apiKey ?? process.env.ANTHROPIC_API_KEY ?? "";
    this.baseUrl = config.baseUrl ?? "https://api.anthropic.com/v1";
    this.model = config.model ?? "claude-3-haiku-20240307";
  }
  async chat(messages: ChatMessage[], options?: ChatCompletionOptions): Promise<AiProviderResponse> {
    const system = messages.filter((m) => m.role === "system").map((m) => m.content).join("\n");
    const nonSystem = messages.filter((m) => m.role !== "system");
    const res = await fetch(`${this.baseUrl}/messages`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-api-key": this.apiKey, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({
        model: this.model,
        system,
        messages: nonSystem.map((m) => ({ role: m.role, content: m.content })),
        max_tokens: options?.maxTokens ?? 1024,
      }),
    });
    if (!res.ok) throw new Error(await res.text());
    const data = await res.json();
    return {
      content: data?.content?.[0]?.text ?? "No response",
      usage: { inputTokens: data?.usage?.input_tokens ?? estimateTokenCount(messages.map(m => m.content).join(" ")), outputTokens: data?.usage?.output_tokens ?? 0 },
      model: this.model,
    };
  }
  async getEmbedding(_text: string): Promise<number[]> {
    throw new Error("Anthropic does not provide embeddings API");
  }
}

class GroqProvider implements AiProvider {
  name = "groq";
  private apiKey: string;
  private baseUrl: string;
  private model: string;
  constructor(config: AiProviderConfig) {
    this.apiKey = config.apiKey ?? process.env.GROQ_API_KEY ?? "";
    this.baseUrl = config.baseUrl ?? "https://api.groq.com/openai/v1";
    this.model = config.model ?? "llama-3.3-70b-versatile";
  }
  async chat(messages: ChatMessage[], options?: ChatCompletionOptions): Promise<AiProviderResponse> {
    const res = await fetchChatCompletion(this.baseUrl, this.apiKey, this.model, messages, options);
    if (!res.ok) throw new Error(await res.text());
    const data = await res.json();
    return {
      content: data?.choices?.[0]?.message?.content ?? "No response",
      usage: { inputTokens: data?.usage?.prompt_tokens ?? estimateTokenCount(messages.map(m => m.content).join(" ")), outputTokens: data?.usage?.completion_tokens ?? 0 },
      model: this.model,
    };
  }
  async getEmbedding(text: string): Promise<number[]> {
    const res = await fetch(`${this.baseUrl}/embeddings`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${this.apiKey}` },
      body: JSON.stringify({ model: "text-embedding-v1", input: text }),
    });
    if (!res.ok) throw new Error(`Embedding error: ${await res.text()}`);
    const data = await res.json();
    return data?.data?.[0]?.embedding ?? [];
  }
}

// ─── ProviderRegistry ──────────────────────────────────────────────────

export class ProviderRegistry {
  private providers = new Map<string, AiProvider>();
  private fallbackOrder: string[][] = [];
  private retryConfig: RetryConfig;
  private usageLogging: boolean;

  constructor(
    configs?: Record<string, AiProviderConfig>,
    retryConfig?: RetryConfig,
    enableUsageLogging = true
  ) {
    this.retryConfig = retryConfig ?? DEFAULT_RETRY_CONFIG;
    this.usageLogging = enableUsageLogging;

    this.registerProvider("deepseek", {
      apiKey: configs?.deepseek?.apiKey ?? process.env.DEEPSEEK_API_KEY,
      baseUrl: configs?.deepseek?.baseUrl ?? process.env.DEEPSEEK_BASE_URL ?? "https://api.deepseek.com",
      model: configs?.deepseek?.model ?? process.env.DEEPSEEK_MODEL ?? "deepseek-chat",
    });
    this.registerProvider("openai", {
      apiKey: configs?.openai?.apiKey ?? process.env.OPENAI_API_KEY,
      baseUrl: configs?.openai?.baseUrl ?? "https://api.openai.com/v1",
      model: configs?.openai?.model ?? process.env.OPENAI_MODEL ?? "gpt-4o-mini",
    });
    this.registerProvider("gemini", {
      apiKey: configs?.gemini?.apiKey ?? process.env.GEMINI_API_KEY,
      baseUrl: configs?.gemini?.baseUrl ?? "https://generativelanguage.googleapis.com/v1beta",
      model: configs?.gemini?.model ?? process.env.GEMINI_MODEL ?? "gemini-2.0-flash",
    });
    this.registerProvider("anthropic", {
      apiKey: configs?.anthropic?.apiKey ?? process.env.ANTHROPIC_API_KEY,
      baseUrl: configs?.anthropic?.baseUrl ?? "https://api.anthropic.com/v1",
      model: configs?.anthropic?.model ?? process.env.ANTHROPIC_MODEL ?? "claude-3-haiku-20240307",
    });
    this.registerProvider("groq", {
      apiKey: configs?.groq?.apiKey ?? process.env.GROQ_API_KEY,
      baseUrl: configs?.groq?.baseUrl ?? "https://api.groq.com/openai/v1",
      model: configs?.groq?.model ?? process.env.GROQ_MODEL ?? "llama-3.3-70b-versatile",
    });
    this.registerProvider("mock", {});

    this.fallbackOrder = [
      ["deepseek", "openai", "gemini"],
      ["openai", "groq"],
      ["gemini", "groq"],
      ["anthropic", "openai"],
      ["groq", "deepseek"],
    ];
  }

  registerProvider(name: string, config: AiProviderConfig): void {
    switch (name) {
      case "deepseek":
        this.providers.set(name, new DeepSeekProvider(config));
        break;
      case "openai":
        this.providers.set(name, new OpenAIProvider(config));
        break;
      case "gemini":
        this.providers.set(name, new GeminiProvider(config));
        break;
      case "anthropic":
        this.providers.set(name, new AnthropicProvider(config));
        break;
      case "groq":
        this.providers.set(name, new GroqProvider(config));
        break;
      case "mock":
        this.providers.set(name, new MockProvider());
        break;
      default:
        throw new Error(`Unknown provider: ${name}`);
    }
  }

  getProvider(name: string): AiProvider | undefined {
    return this.providers.get(name);
  }

  getDefaultProviderName(): string {
    return process.env.AI_PROVIDER ?? "deepseek";
  }

  async chat(
    messages: ChatMessage[],
    options?: ChatCompletionOptions & {
      provider?: string;
      feature?: string;
      studentId?: string;
      traceId?: string;
    }
  ): Promise<AiProviderResponse> {
    const traceId = options?.traceId ?? uuid();
    const feature = options?.feature ?? "unknown";
    const preferredProvider = options?.provider ?? this.getDefaultProviderName();
    const startTime = Date.now();

    const attemptCall = async (providerName: string): Promise<AiProviderResponse> => {
      const provider = this.providers.get(providerName);
      if (!provider) throw new AiProviderError(
        `Provider ${providerName} not registered`,
        AiErrorCode.PROVIDER_UNAVAILABLE,
        providerName,
        false
      );
      await defaultRateLimiter.checkRateLimit(providerName);
      return withTimeout(provider.chat(messages, options));
    };

    const tryWithRetry = async (providerName: string): Promise<AiProviderResponse> => {
      let lastError: AiProviderError | null = null;
      for (let attempt = 0; attempt <= this.retryConfig.maxRetries; attempt++) {
        try {
          return await attemptCall(providerName);
        } catch (err) {
          lastError = classifyError(err, providerName);
          if (!lastError.retryable || attempt >= this.retryConfig.maxRetries) break;
          const delay = Math.min(
            this.retryConfig.baseDelayMs * Math.pow(2, attempt),
            this.retryConfig.maxDelayMs
          );
          await sleep(delay);
        }
      }
      throw lastError ?? new AiProviderError("Unknown error", AiErrorCode.UNKNOWN, providerName, false);
    };

    const tryWithFallback = async (): Promise<AiProviderResponse> => {
      const fallbackChain = this.fallbackOrder.find((chain) => chain[0] === preferredProvider)
        ?? [preferredProvider, ...this.providers.keys()].filter((p) => p !== "mock");

      for (let i = 0; i < fallbackChain.length; i++) {
        const provider = fallbackChain[i];
        if (provider === "mock") continue;
        try {
          return await tryWithRetry(provider);
        } catch {
          if (i < fallbackChain.length - 1) continue;
          throw new AiProviderError(
            `All providers failed for ${preferredProvider}`,
            AiErrorCode.PROVIDER_UNAVAILABLE,
            preferredProvider,
            false
          );
        }
      }
      throw new AiProviderError(
        `No providers available for ${preferredProvider}`,
        AiErrorCode.PROVIDER_UNAVAILABLE,
        preferredProvider,
        false
      );
    };

    try {
      const result = await tryWithFallback();
      const duration = Date.now() - startTime;

      if (this.usageLogging) {
        const logEntry: SafeLogEntry = {
          timestamp: new Date().toISOString(),
          provider: preferredProvider,
          model: result.model,
          feature,
          studentId: options?.studentId,
          traceId,
          inputTokens: result.usage.inputTokens,
          outputTokens: result.usage.outputTokens,
          durationMs: duration,
          success: true,
        };
        recordAiUsage(logEntry).catch(() => {});
      }
      return result;
    } catch (err) {
      const duration = Date.now() - startTime;
      const aiError = err instanceof AiProviderError ? err : classifyError(err, preferredProvider);

      if (this.usageLogging) {
        const inputTokens = messages.reduce((s, m) => s + estimateTokenCount(m.content), 0);
        const logEntry: SafeLogEntry = {
          timestamp: new Date().toISOString(),
          provider: preferredProvider,
          model: options?.provider ?? this.getDefaultProviderName(),
          feature,
          studentId: options?.studentId,
          traceId,
          inputTokens,
          outputTokens: 0,
          durationMs: duration,
          success: false,
          errorCode: aiError.code,
        };
        recordAiUsage(logEntry).catch(() => {});
      }
      throw aiError;
    }
  }
}

export const defaultRegistry = new ProviderRegistry();
