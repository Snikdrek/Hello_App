import { randomUUID } from "node:crypto";
import { z } from "zod";
import { hashPassword, startSession } from "@/lib/auth";
import { DbMissingError, sql } from "@/lib/db";

const Body = z.object({
  name: z.string().trim().min(1, "Enter your name.").max(60),
  email: z.email("Enter a valid email address.").transform((e) => e.toLowerCase()),
  password: z.string().min(8, "Use at least 8 characters for your password.").max(200),
});

export async function POST(request: Request) {
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: { code: "invalid_input", message: parsed.error.issues[0]?.message } }, { status: 400 });
  }
  try {
    const q = await sql();
    const { name, email, password } = parsed.data;
    const exists = await q`SELECT 1 FROM users WHERE email = ${email}`;
    if (exists.length) {
      return Response.json({ error: { code: "email_taken", message: "An account with this email already exists. Try signing in." } }, { status: 409 });
    }
    const id = randomUUID();
    await q`INSERT INTO users (id, email, name, password_hash) VALUES (${id}, ${email}, ${name}, ${await hashPassword(password)})`;
    await startSession(id);
    return Response.json({ user: { id, email, name } }, { status: 201 });
  } catch (e) {
    if (e instanceof DbMissingError) return Response.json({ error: { code: "no_db", message: e.message } }, { status: 503 });
    console.error(e);
    return Response.json({ error: { code: "internal", message: "Couldn't create the account. Please try again." } }, { status: 500 });
  }
}
