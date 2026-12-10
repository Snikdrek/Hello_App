import { randomUUID } from "node:crypto";
import { currentUser } from "@/lib/auth";
import { hasDb, saveCheck } from "@/lib/db";
import { AiError } from "@/lib/gemini";
import { runCheck, type StepEvent } from "@/lib/pipeline";
import { CheckRequest, type CheckResult } from "@/lib/schemas";

export const maxDuration = 60;

const MAX_BODY = 4_000_000; // stay under Vercel's 4.5 MB request limit

function errorJson(status: number, code: string, message: string) {
  return Response.json({ error: { code, message } }, { status });
}

/**
 * POST /api/check
 * Body: { type: "link"|"message"|"email"|"phone"|"screenshot", content?: string, image?: { mimeType, data(base64) } }
 * Default response: NDJSON stream of {type:"step"} events, then {type:"result", data} or {type:"error", error}.
 * With ?stream=0: a single JSON CheckResult (or {error}).
 */
export async function POST(request: Request) {
  const len = Number(request.headers.get("content-length") ?? 0);
  if (len > MAX_BODY) return errorJson(413, "too_large", "That file is too large. Please use an image under 4 MB.");

  let raw: string;
  try {
    raw = await request.text();
  } catch {
    return errorJson(400, "bad_request", "Couldn't read the request.");
  }
  if (raw.length > MAX_BODY) return errorJson(413, "too_large", "That file is too large. Please use an image under 4 MB.");

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return errorJson(400, "invalid_json", "The request body must be JSON.");
  }
  const parsed = CheckRequest.safeParse(body);
  if (!parsed.success) {
    return errorJson(400, "invalid_input", parsed.error.issues[0]?.message ?? "Invalid input.");
  }
  if (!process.env.GEMINI_API_KEY) {
    return errorJson(503, "missing_key", "The analysis service isn't configured yet (GEMINI_API_KEY is missing on the server).");
  }

  const user = await currentUser();
  const stream = new URL(request.url).searchParams.get("stream") !== "0";

  const finish = async (emit: (e: StepEvent) => void): Promise<CheckResult> => {
    const partial = await runCheck(parsed.data, emit);
    const result: CheckResult = { ...partial, id: randomUUID(), createdAt: new Date().toISOString(), saved: false };
    if (hasDb()) {
      result.saved = true; // set before saving so the stored copy says so too
      try {
        await saveCheck(result, user?.id ?? null);
      } catch (e) {
        result.saved = false;
        console.error("saveCheck failed", e);
      }
    }
    return result;
  };

  const toError = (e: unknown) => {
    if (e instanceof AiError) {
      const status = e.code === "busy" ? 429 : e.code === "timeout" ? 504 : e.code === "missing_key" ? 503 : 502;
      return { status, code: e.code, message: e.message };
    }
    console.error(e);
    return { status: 500, code: "internal", message: "Something went wrong on our side. Please try again." };
  };

  if (!stream) {
    try {
      return Response.json(await finish(() => {}));
    } catch (e) {
      const err = toError(e);
      return errorJson(err.status, err.code, err.message);
    }
  }

  const enc = new TextEncoder();
  const body$ = new ReadableStream({
    async start(controller) {
      const send = (obj: unknown) => controller.enqueue(enc.encode(JSON.stringify(obj) + "\n"));
      try {
        const result = await finish(send);
        send({ type: "result", data: result });
      } catch (e) {
        const err = toError(e);
        send({ type: "error", error: { code: err.code, message: err.message } });
      } finally {
        controller.close();
      }
    },
  });
  return new Response(body$, {
    headers: { "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "no-store", "x-accel-buffering": "no" },
  });
}
