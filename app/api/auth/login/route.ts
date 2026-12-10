import { z } from "zod";
import { startSession, verifyPassword } from "@/lib/auth";
import { DbMissingError, sql } from "@/lib/db";

const Body = z.object({
  email: z.string().trim().toLowerCase().min(1, "Enter your email."),
  password: z.string().min(1, "Enter your password."),
});

export async function POST(request: Request) {
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: { code: "invalid_input", message: parsed.error.issues[0]?.message } }, { status: 400 });
  }
  try {
    const q = await sql();
    const rows = (await q`SELECT id, name, email, password_hash FROM users WHERE email = ${parsed.data.email}`) as {
      id: string; name: string; email: string; password_hash: string;
    }[];
    const u = rows[0];
    if (!u || !(await verifyPassword(parsed.data.password, u.password_hash))) {
      return Response.json({ error: { code: "bad_credentials", message: "That email and password don't match." } }, { status: 401 });
    }
    await startSession(u.id);
    return Response.json({ user: { id: u.id, email: u.email, name: u.name } });
  } catch (e) {
    if (e instanceof DbMissingError) return Response.json({ error: { code: "no_db", message: e.message } }, { status: 503 });
    console.error(e);
    return Response.json({ error: { code: "internal", message: "Couldn't sign in. Please try again." } }, { status: 500 });
  }
}
