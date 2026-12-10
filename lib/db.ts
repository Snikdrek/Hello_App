import { neon, type NeonQueryFunction } from "@neondatabase/serverless";
import type { CheckResult } from "@/lib/schemas";

/**
 * Postgres (Neon) over HTTP. Works on Vercel functions with no connection pool.
 * Tables are created on first use, so there is no separate migration step.
 */
let sqlFn: NeonQueryFunction<false, false> | null = null;
let ready: Promise<void> | null = null;

export function hasDb() {
  return Boolean(process.env.DATABASE_URL);
}

export class DbMissingError extends Error {
  constructor() {
    super("Accounts are not available: the server has no DATABASE_URL set.");
  }
}

export async function sql() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new DbMissingError();
  sqlFn ??= neon(url);
  ready ??= migrate(sqlFn).catch((e) => {
    ready = null;
    throw e;
  });
  await ready;
  return sqlFn;
}

async function migrate(q: NeonQueryFunction<false, false>) {
  await q`CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`;
  await q`CREATE TABLE IF NOT EXISTS checks (
    id UUID PRIMARY KEY,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    input_type TEXT NOT NULL,
    preview TEXT NOT NULL,
    verdict TEXT NOT NULL,
    score INT NOT NULL,
    result JSONB NOT NULL,
    feedback TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`;
  await q`CREATE INDEX IF NOT EXISTS checks_user_created ON checks (user_id, created_at DESC)`;
}

export type CheckRow = {
  id: string;
  input_type: string;
  preview: string;
  verdict: string;
  score: number;
  feedback: string | null;
  created_at: string;
};

export function previewOf(r: CheckResult) {
  const base = r.input.content.trim() || (r.extractedText ? `Screenshot: ${r.extractedText}` : "Screenshot");
  return base.replace(/\s+/g, " ").slice(0, 140);
}

export async function saveCheck(r: CheckResult, userId: string | null) {
  const q = await sql();
  await q`INSERT INTO checks (id, user_id, input_type, preview, verdict, score, result)
          VALUES (${r.id}, ${userId}, ${r.input.type}, ${previewOf(r)}, ${r.verdict}, ${r.score}, ${JSON.stringify(r)}::jsonb)`;
}

export async function getCheck(id: string): Promise<{ result: CheckResult; userId: string | null; feedback: string | null } | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const q = await sql();
  const rows = (await q`SELECT result, user_id, feedback FROM checks WHERE id = ${id}`) as {
    result: CheckResult; user_id: string | null; feedback: string | null;
  }[];
  if (!rows[0]) return null;
  return { result: rows[0].result, userId: rows[0].user_id, feedback: rows[0].feedback };
}

export async function listChecks(userId: string): Promise<CheckRow[]> {
  const q = await sql();
  return (await q`SELECT id, input_type, preview, verdict, score, feedback, created_at
                  FROM checks WHERE user_id = ${userId} ORDER BY created_at DESC LIMIT 200`) as CheckRow[];
}
