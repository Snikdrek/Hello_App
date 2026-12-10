"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { useAuth } from "./auth";
import { Logo } from "./app-shell";
import { Button, Field, Input } from "./ui";

export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const router = useRouter();
  const sp = useSearchParams();
  const next = sp.get("next")?.startsWith("/") ? sp.get("next")! : "/history";
  const { refresh } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const r = await fetch(`/api/auth/${mode}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(mode === "signup" ? { name, email, password } : { email, password }),
      });
      const d = await r.json().catch(() => null);
      if (!r.ok) {
        setError(d?.error?.message ?? "Something went wrong.");
        return;
      }
      await refresh();
      toast.success(mode === "signup" ? "Account created" : `Welcome back, ${d.user.name.split(" ")[0]}`);
      router.push(next);
    } catch {
      setError("Couldn't reach the server. Check your connection.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-sm flex-col px-4 py-10 sm:py-20">
      <Logo className="self-start" />
      <h1 className="mt-8 font-display text-32 tracking-[-0.01em]">{mode === "login" ? "Sign in" : "Create your account"}</h1>
      <p className="mt-2 text-14 text-muted">
        {mode === "login" ? "Your saved checks are waiting in your dashboard." : "Save your checks and come back to them any time."}
      </p>
      <form onSubmit={submit} className="mt-8 flex flex-col gap-4" noValidate>
        {mode === "signup" && (
          <Field label="Name" htmlFor="name">
            <Input id="name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} required />
          </Field>
        )}
        <Field label="Email" htmlFor="email">
          <Input id="email" type="email" autoComplete="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </Field>
        <Field label="Password" htmlFor="password" hint={mode === "signup" ? "At least 8 characters." : undefined}>
          <Input
            id="password"
            type="password"
            autoComplete={mode === "signup" ? "new-password" : "current-password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={mode === "signup" ? 8 : undefined}
          />
        </Field>
        {error && (
          <p role="alert" className="rounded-control border border-danger-line bg-danger-soft px-3 py-2.5 text-14 text-danger">{error}</p>
        )}
        <Button type="submit" size="lg" loading={busy} className="mt-2">
          {mode === "login" ? "Sign in" : "Create account"}
        </Button>
      </form>
      <p className="mt-6 text-14 text-muted">
        {mode === "login" ? "New to Revscam? " : "Already have an account? "}
        <Link href={`/${mode === "login" ? "signup" : "login"}?next=${encodeURIComponent(next)}`} className="font-medium text-accent underline-offset-4 hover:underline">
          {mode === "login" ? "Create an account" : "Sign in"}
        </Link>
      </p>
    </div>
  );
}
