import { z } from "zod";
import { currentUser } from "@/lib/auth";
import { getCheck, hasDb, sql } from "@/lib/db";


/** GET /api/checks/:id → a saved check result (anyone with the link can view it). */
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!hasDb()) return Response.json({ error: { code: "not_found", message: "Not found." } }, { status: 404 });
  const row = await getCheck(id);
  if (!row) return Response.json({ error: { code: "not_found", message: "This result doesn't exist or was deleted." } }, { status: 404 });
  // Anything read back from the database was saved (older rows stored saved: false)
  return Response.json({ result: { ...row.result, saved: true }, feedback: row.feedback });
}

const Feedback = z.object({ feedback: z.enum(["right", "wrong"]) });

/** POST /api/checks/:id → "Was this right?" feedback. */
export async function POST(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const parsed = Feedback.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: { code: "invalid_input", message: "feedback must be 'right' or 'wrong'." } }, { status: 400 });
  if (!hasDb()) return Response.json({ ok: true, saved: false });
  const row = await getCheck(id);
  if (!row) return Response.json({ error: { code: "not_found", message: "Not found." } }, { status: 404 });
  const user = await currentUser();
  if (row.userId && row.userId !== user?.id) {
    return Response.json({ error: { code: "forbidden", message: "Only the owner can rate this result." } }, { status: 403 });
  }
  const q = await sql();
  await q`UPDATE checks SET feedback = ${parsed.data.feedback} WHERE id = ${id}`;
  return Response.json({ ok: true, saved: true });
}

/** DELETE /api/checks/:id → owner deletes one check. */
export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const user = await currentUser();
  if (!user) return Response.json({ error: { code: "unauthorized", message: "Please sign in." } }, { status: 401 });
  const q = await sql();
  await q`DELETE FROM checks WHERE id = ${id} AND user_id = ${user.id}`;
  return Response.json({ ok: true });
}
