const DEEPSEEK_BASE_URL = process.env.DEEPSEEK_BASE_URL ?? "https://api.deepseek.com";
const DEEPSEEK_MODEL = process.env.DEEPSEEK_MODEL ?? "deepseek-chat";

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export class DeepSeekError extends Error {}

/**
 * Calls DeepSeek's OpenAI-compatible chat completions endpoint and returns
 * the assistant's text content. Throws DeepSeekError on failure.
 *
 * Pass jsonMode: true to ask DeepSeek to return raw JSON (used for
 * structured outputs like study-aid generation).
 */
export async function callDeepSeek(
  messages: ChatMessage[],
  options?: { jsonMode?: boolean }
): Promise<string> {
  const apiKey = process.env.DEEPSEEK_API_KEY;
  if (!apiKey) {
    throw new DeepSeekError("DEEPSEEK_API_KEY is not set on the server");
  }

  const res = await fetch(`${DEEPSEEK_BASE_URL}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: DEEPSEEK_MODEL,
      messages,
      ...(options?.jsonMode ? { response_format: { type: "json_object" } } : {}),
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new DeepSeekError(`DeepSeek error: ${errText}`);
  }

  const data = await res.json();
  const content = data?.choices?.[0]?.message?.content;
  if (!content) {
    throw new DeepSeekError("No content returned from DeepSeek");
  }
  return content;
}

/** Strips ```json fences if the model wraps its JSON output in markdown. */
export function parseJsonResponse<T>(raw: string): T {
  const cleaned = raw.replace(/```json|```/g, "").trim();
  return JSON.parse(cleaned) as T;
}
