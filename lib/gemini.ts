import { ApiError, GoogleGenAI, ThinkingLevel, type Part } from "@google/genai";
import type { z } from "zod";
import { toGeminiSchema } from "@/lib/schemas";

export const PRIMARY_MODEL = process.env.GEMINI_MODEL || "gemini-3.8-flash";
export const FALLBACK_MODEL = process.env.GEMINI_FALLBACK_MODEL || "gemini-3.6-flash";
/** Last-resort models. Each Gemini model has its own free-tier quota, and Flash-Lite's is larger. */
const EXTRA_MODELS = (process.env.GEMINI_EXTRA_MODELS || "gemini-3.1-flash-lite,gemini-3.5-flash-lite")
  .split(",")
  .map((m) => m.trim())
  .filter(Boolean);

/** Models that just returned 429 are skipped for a while (per warm server instance). */
const coolingDown = new Map<string, number>();
const COOLDOWN_MS = 60_000;

export class AiError extends Error {
  constructor(public code: "missing_key" | "busy" | "bad_output" | "timeout" | "failed", message: string) {
    super(message);
  }
}

let client: GoogleGenAI | null = null;
function ai() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new AiError("missing_key", "The server has no GEMINI_API_KEY set.");
  client ??= new GoogleGenAI({ apiKey });
  return client;
}

/**
 * One structured Gemini call. Tries the primary model, falls back on
 * not-found / rate-limit / overload errors, and retries once if the JSON
 * doesn't match the schema. Returns the parsed object and the model used.
 */
export async function callJSON<T>(opts: {
  schema: z.ZodType<T>;
  system: string;
  parts: Part[];
  timeoutMs?: number;
  temperature?: number;
}): Promise<{ data: T; model: string }> {
  const all = [...new Set([PRIMARY_MODEL, FALLBACK_MODEL, ...EXTRA_MODELS])];
  const now = Date.now();
  const ready = all.filter((m) => (coolingDown.get(m) ?? 0) <= now);
  const models = ready.length ? ready : all;
  let lastErr: unknown;
  const statuses: number[] = [];
  for (const model of models) {
    for (let attempt = 0; attempt < 2; attempt++) {
      if (attempt > 0 && lastErr instanceof ApiError) await new Promise((r) => setTimeout(r, 1200)); // brief backoff before retrying
      try {
        const res = await ai().models.generateContent({
          model,
          contents: [{ role: "user", parts: opts.parts }],
          config: {
            systemInstruction: opts.system,
            responseMimeType: "application/json",
            responseJsonSchema: toGeminiSchema(opts.schema),
            temperature: opts.temperature ?? 0.2,
            // Gemini 3 defaults to medium/high thinking, which can take 20-30 s. Low is
            // supported on every Gemini 3 model and is plenty for this task.
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            abortSignal: AbortSignal.timeout(opts.timeoutMs ?? 25_000),
          },
        });
        const parsed = opts.schema.safeParse(JSON.parse(res.text ?? ""));
        if (parsed.success) return { data: parsed.data, model };
        lastErr = new AiError("bad_output", "The AI returned an unexpected format.");
      } catch (e) {
        lastErr = e;
        if (e instanceof AiError && e.code === "missing_key") throw e;
        if (e instanceof SyntaxError) continue; // malformed JSON: retry same model
        if (e instanceof ApiError) {
          statuses.push(e.status);
          if (e.status === 429) coolingDown.set(model, Date.now() + COOLDOWN_MS);
          console.error(`Gemini ${model} attempt ${attempt + 1}: ${e.status} ${e.message.slice(0, 200)}`);
          if ((e.status === 503 || e.status === 500) && attempt === 0) continue; // overloaded: retry once
          break; // 404/429/4xx or second failure: try the fallback model
        }
        if (e instanceof Error && (e.name === "TimeoutError" || e.name === "AbortError")) {
          // No time left in the request budget for another model
          throw new AiError("timeout", "The analysis took too long. Please try again.");
        }
        throw e;
      }
    }
  }
  // Report the most useful cause, not just the last one (a 429 on the main model can hide behind a 503 on the fallback)
  if (statuses.includes(429) || statuses.includes(503)) {
    throw new AiError("busy", "The analysis service is busy right now. Please try again in a minute.");
  }
  if (lastErr instanceof ApiError) {
    if (lastErr.status === 400 || lastErr.status === 403) throw new AiError("failed", `The AI service rejected the request (${lastErr.status}). Check the API key and model name.`);
    throw new AiError("failed", `The AI service returned an error (${lastErr.status}).`);
  }
  if (lastErr instanceof Error && (lastErr.name === "TimeoutError" || lastErr.name === "AbortError")) {
    throw new AiError("timeout", "The analysis took too long. Please try again.");
  }
  if (lastErr instanceof AiError) throw lastErr;
  throw new AiError("failed", "The analysis couldn't be completed.");
}
