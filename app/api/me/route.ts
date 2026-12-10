import { z } from "zod";
import { currentUser, endSession } from "@/lib/auth";
import { listChecks, sql } from "@/lib/db";


/** GET /api/me → the signed-in user and their saved checks (dashboard data). */
export async function GET() {
  const user = await currentUser();
  if (!user) return Response.json({ user: null, checks: [] });
  return Response.json({ user, checks: await listChecks(user.id) });
}

const Patch = z.object({ name: z.string().trim().min(1).max(60) });

/** PATCH /api/me → update display name. */
export async function PATCH(request: Request) {
  const user = await currentUser();
  if (!user) return Response.json({ error: { code: "unauthorized", message: "Please sign in." } }, { status: 401 });
  const parsed = Patch.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: { code: "invalid_input", message: "Enter a name." } }, { status: 400 });
  const q = await sql();
  await q`UPDATE users SET name = ${parsed.data.name} WHERE id = ${user.id}`;
  return Response.json({ user: { ...user, name: parsed.data.name } });
}

/** DELETE /api/me?what=history|account */
export async function DELETE(request: Request) {
  const user = await currentUser();
  if (!user) return Response.json({ error: { code: "unauthorized", message: "Please sign in." } }, { status: 401 });
  const what = new URL(request.url).searchParams.get("what");
  const q = await sql();
  if (what === "account") {
    await q`DELETE FROM users WHERE id = ${user.id}`; // checks cascade
    await endSession();
  } else {
    await q`DELETE FROM checks WHERE user_id = ${user.id}`;
  }
  return Response.json({ ok: true });
}
