import type { AiProvider, AiProviderResponse, ChatMessage, ChatCompletionOptions } from "./types.js";

export class MockProvider implements AiProvider {
  name = "mock";
  private responseDelayMs: number;

  constructor(responseDelayMs = 50) {
    this.responseDelayMs = responseDelayMs;
  }

  async chat(
    _messages: ChatMessage[],
    options?: ChatCompletionOptions
  ): Promise<AiProviderResponse> {
    await new Promise((r) => setTimeout(r, this.responseDelayMs));

    const isJson = options?.jsonMode ?? false;
    const lastUserMsg = [..._messages].reverse().find((m) => m.role === "user");

    let content: string;
    if (isJson) {
      content = JSON.stringify({
        mock: true,
        message: `[MOCK] Generated response for: ${(lastUserMsg?.content ?? "").slice(0, 80)}...`,
        title: "Mock Response",
        items: [
          { id: "1", text: "Mock item 1" },
          { id: "2", text: "Mock item 2" },
        ],
      });
    } else {
      content = `[MOCK] This is a mock response.\n\nIn reply to: ${(lastUserMsg?.content ?? "").slice(0, 120)}`;
    }

    return {
      content,
      usage: { inputTokens: 50, outputTokens: content.length / 4 },
      model: "mock-v1",
    };
  }

  async getEmbedding(_text: string): Promise<number[]> {
    await new Promise((r) => setTimeout(r, 10));
    return Array(128).fill(0.1);
  }
}
