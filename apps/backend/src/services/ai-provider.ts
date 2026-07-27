import {
  defaultRegistry,
  MockProvider,
} from "./ai/index.js";

// ═══════════════════════════════════════════════════════════════════════
// Re-exports from the new ai/ module for backward compatibility.
// New code should import directly from "./ai/index.js".
// ═══════════════════════════════════════════════════════════════════════

export interface AiProviderConfig {
  apiKey?: string;
  baseUrl?: string;
  model?: string;
}

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface ChatCompletionOptions {
  temperature?: number;
  maxTokens?: number;
  jsonMode?: boolean;
}

export interface AiProvider {
  chat(messages: ChatMessage[], options?: ChatCompletionOptions): Promise<string>;
  getEmbedding(text: string): Promise<number[]>;
  name: string;
}

class DeepSeekProvider implements AiProvider {
  name = "deepseek";
  private apiKey: string;
  private baseUrl: string;
  private model: string;

  constructor(config: AiProviderConfig) {
    this.apiKey = config.apiKey ?? process.env.DEEPSEEK_API_KEY ?? "";
    this.baseUrl = config.baseUrl ?? process.env.DEEPSEEK_BASE_URL ?? "https://api.deepseek.com";
    this.model = config.model ?? process.env.DEEPSEEK_MODEL ?? "deepseek-chat";
  }

  async chat(messages: ChatMessage[], options?: ChatCompletionOptions): Promise<string> {
    const res = await defaultRegistry.getProvider("deepseek")!.chat(
      messages as any,
      options
    );
    return res.content;
  }

  async getEmbedding(text: string): Promise<number[]> {
    return defaultRegistry.getProvider("deepseek")!.getEmbedding(text);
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

  async chat(messages: ChatMessage[], options?: ChatCompletionOptions): Promise<string> {
    const res = await defaultRegistry.getProvider("openai")!.chat(messages as any, options);
    return res.content;
  }

  async getEmbedding(text: string): Promise<number[]> {
    return defaultRegistry.getProvider("openai")!.getEmbedding(text);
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

  async chat(messages: ChatMessage[], options?: ChatCompletionOptions): Promise<string> {
    const res = await defaultRegistry.getProvider("gemini")!.chat(messages as any, options);
    return res.content;
  }

  async getEmbedding(text: string): Promise<number[]> {
    return defaultRegistry.getProvider("gemini")!.getEmbedding(text);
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

  async chat(messages: ChatMessage[], options?: ChatCompletionOptions): Promise<string> {
    const res = await defaultRegistry.getProvider("anthropic")!.chat(messages as any, options);
    return res.content;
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

  async chat(messages: ChatMessage[], options?: ChatCompletionOptions): Promise<string> {
    const res = await defaultRegistry.getProvider("groq")!.chat(messages as any, options);
    return res.content;
  }

  async getEmbedding(text: string): Promise<number[]> {
    return defaultRegistry.getProvider("groq")!.getEmbedding(text);
  }
}

export function createAiProvider(providerName: string, config?: AiProviderConfig): AiProvider {
  const providers: Record<string, new (config: AiProviderConfig) => AiProvider> = {
    deepseek: DeepSeekProvider,
    openai: OpenAIProvider,
    gemini: GeminiProvider,
    anthropic: AnthropicProvider,
    groq: GroqProvider,
    mock: MockProvider as unknown as new (config: AiProviderConfig) => AiProvider,
  };
  const Provider = providers[providerName.toLowerCase()];
  if (!Provider) throw new Error(`Unknown AI provider: ${providerName}`);
  return new Provider(config ?? {});
}

let defaultProviderInstance: AiProvider | null = null;

export function getDefaultAiProvider(): AiProvider {
  if (!defaultProviderInstance) {
    const providerName = process.env.AI_PROVIDER ?? "deepseek";
    defaultProviderInstance = createAiProvider(providerName);
  }
  return defaultProviderInstance;
}

export { AnthropicProvider, GroqProvider };
