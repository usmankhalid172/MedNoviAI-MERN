/**
 * Server-only AI provider calls (Gemini primary, Groq fallback) via fetch.
 * No SDK dependencies. Keys come from server env vars only:
 *   GEMINI_API_KEYS (comma-separated, rotated) or GEMINI_API_KEY
 *   GROQ_API_KEYS   (comma-separated, rotated) or GROQ_API_KEY
 *   GEMINI_MODEL (default gemini-2.5-flash)
 *   GROQ_MODEL   (default llama-3.3-70b-versatile)
 */
import {
  TRIAGE_SYSTEM_PROMPT,
  type TriageHistoryMessage,
} from "./triage";

export type AiProvider = "gemini" | "groq";

export interface AiCompletion {
  text: string;
  provider: AiProvider;
}

export function parseApiKeys(
  plural: string | undefined,
  singular: string | undefined
): string[] {
  const keys = (plural ?? "")
    .split(",")
    .map((key) => key.trim())
    .filter(Boolean);
  const single = singular?.trim();
  if (single && !keys.includes(single)) keys.push(single);
  return keys;
}

export function geminiApiKeys(): string[] {
  return parseApiKeys(process.env.GEMINI_API_KEYS, process.env.GEMINI_API_KEY);
}

export function groqApiKeys(): string[] {
  return parseApiKeys(process.env.GROQ_API_KEYS, process.env.GROQ_API_KEY);
}

export function isAiConfigured(): boolean {
  return geminiApiKeys().length > 0 || groqApiKeys().length > 0;
}

const PROVIDER_TIMEOUT_MS = 30_000;

async function fetchWithTimeout(
  url: string,
  init: RequestInit
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), PROVIDER_TIMEOUT_MS);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function callGemini(
  apiKey: string,
  message: string,
  history: TriageHistoryMessage[]
): Promise<string> {
  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";

  const contents = [
    ...history.map((item) => ({
      role: item.role === "assistant" ? "model" : "user",
      parts: [{ text: item.content }],
    })),
    { role: "user", parts: [{ text: message }] },
  ];

  const response = await fetchWithTimeout(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: TRIAGE_SYSTEM_PROMPT }] },
        contents,
        generationConfig: {
          temperature: 0.3,
          responseMimeType: "application/json",
        },
      }),
    }
  );

  if (!response.ok) {
    throw new Error(`Gemini request failed with ${response.status}`);
  }
  const data = (await response.json()) as {
    candidates?: Array<{
      content?: { parts?: Array<{ text?: string }> };
    }>;
  };
  const text = data.candidates?.[0]?.content?.parts
    ?.map((part) => part.text ?? "")
    .join("")
    .trim();
  if (!text) throw new Error("Gemini returned an empty response");
  return text;
}

async function callGroq(
  apiKey: string,
  message: string,
  history: TriageHistoryMessage[]
): Promise<string> {
  const model = process.env.GROQ_MODEL || "llama-3.3-70b-versatile";

  const response = await fetchWithTimeout(
    "https://api.groq.com/openai/v1/chat/completions",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.3,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: TRIAGE_SYSTEM_PROMPT },
          ...history.map((item) => ({
            role: item.role,
            content: item.content,
          })),
          { role: "user", content: message },
        ],
      }),
    }
  );

  if (!response.ok) {
    throw new Error(`Groq request failed with ${response.status}`);
  }
  const data = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const text = data.choices?.[0]?.message?.content?.trim();
  if (!text) throw new Error("Groq returned an empty response");
  return text;
}

/**
 * Try Gemini first, then Groq. Throws only when every configured
 * provider fails; callers check isAiConfigured() for the honest
 * "not configured" path.
 */
export async function runTriageCompletion(
  message: string,
  history: TriageHistoryMessage[]
): Promise<AiCompletion> {
  const attempts: Array<{
    provider: AiProvider;
    run: () => Promise<string>;
  }> = [];
  for (const key of geminiApiKeys()) {
    attempts.push({ provider: "gemini", run: () => callGemini(key, message, history) });
  }
  for (const key of groqApiKeys()) {
    attempts.push({ provider: "groq", run: () => callGroq(key, message, history) });
  }

  let lastError: unknown = null;
  for (const attempt of attempts) {
    try {
      const text = await attempt.run();
      return { text, provider: attempt.provider };
    } catch (error) {
      lastError = error;
      console.error(`AI provider ${attempt.provider} failed:`, error);
    }
  }
  throw lastError ?? new Error("No AI provider configured");
}
