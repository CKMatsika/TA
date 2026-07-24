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

export class DeepSeekProvider implements AiProvider {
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
    const res = await fetch(`${this.baseUrl}/chat/completions`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${this.apiKey}` },
      body: JSON.stringify({
        model: this.model,
        messages,
        temperature: options?.temperature ?? 0.2,
        max_tokens: options?.maxTokens,
        ...(options?.jsonMode ? { response_format: { type: "json_object" } } : {}),
      }),
    });
    if (!res.ok) throw new Error(`DeepSeek error: ${await res.text()}`);
    const data = await res.json();
    return data?.choices?.[0]?.message?.content ?? "No response";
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

export class OpenAIProvider implements AiProvider {
  name = "openai";
  private apiKey: string;
  private baseUrl: string;
  private model: string;

  constructor(config: AiProviderConfig) {
    this.apiKey = config.apiKey ?? process.env.OPENAI_API_KEY ?? "";
    this.baseUrl = config.baseUrl ?? process.env.OPENAI_BASE_URL ?? "https://api.openai.com/v1";
    this.model = config.model ?? process.env.OPENAI_MODEL ?? "gpt-4o-mini";
  }

  async chat(messages: ChatMessage[], options?: ChatCompletionOptions): Promise<string> {
    const res = await fetch(`${this.baseUrl}/chat/completions`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${this.apiKey}` },
      body: JSON.stringify({
        model: this.model,
        messages,
        temperature: options?.temperature ?? 0.2,
        max_tokens: options?.maxTokens,
        ...(options?.jsonMode ? { response_format: { type: "json_object" } } : {}),
      }),
    });
    if (!res.ok) throw new Error(`OpenAI error: ${await res.text()}`);
    const data = await res.json();
    return data?.choices?.[0]?.message?.content ?? "No response";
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

export class GeminiProvider implements AiProvider {
  name = "gemini";
  private apiKey: string;
  private baseUrl: string;
  private model: string;

  constructor(config: AiProviderConfig) {
    this.apiKey = config.apiKey ?? process.env.GEMINI_API_KEY ?? "";
    this.baseUrl = config.baseUrl ?? "https://generativelanguage.googleapis.com/v1beta";
    this.model = config.model ?? process.env.GEMINI_MODEL ?? "gemini-2.0-flash";
  }

  async chat(messages: ChatMessage[], options?: ChatCompletionOptions): Promise<string> {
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
    if (!res.ok) throw new Error(`Gemini error: ${await res.text()}`);
    const data = await res.json();
    return data?.candidates?.[0]?.content?.parts?.[0]?.text ?? "No response";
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
    this.model = config.model ?? process.env.ANTHROPIC_MODEL ?? "claude-3-haiku-20240307";
  }

  async chat(messages: ChatMessage[], options?: ChatCompletionOptions): Promise<string> {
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
    if (!res.ok) throw new Error(`Anthropic error: ${await res.text()}`);
    const data = await res.json();
    return data?.content?.[0]?.text ?? "No response";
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
    this.model = config.model ?? process.env.GROQ_MODEL ?? "llama-3.3-70b-versatile";
  }

  async chat(messages: ChatMessage[], options?: ChatCompletionOptions): Promise<string> {
    const res = await fetch(`${this.baseUrl}/chat/completions`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${this.apiKey}` },
      body: JSON.stringify({
        model: this.model,
        messages,
        temperature: options?.temperature ?? 0.2,
        max_tokens: options?.maxTokens,
        ...(options?.jsonMode ? { response_format: { type: "json_object" } } : {}),
      }),
    });
    if (!res.ok) throw new Error(`Groq error: ${await res.text()}`);
    const data = await res.json();
    return data?.choices?.[0]?.message?.content ?? "No response";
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

export function createAiProvider(providerName: string, config?: AiProviderConfig): AiProvider {
  const providers: Record<string, new (config: AiProviderConfig) => AiProvider> = {
    deepseek: DeepSeekProvider,
    openai: OpenAIProvider,
    gemini: GeminiProvider,
    anthropic: AnthropicProvider,
    groq: GroqProvider,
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