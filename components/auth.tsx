"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";

export type User = { id: string; email: string; name: string; createdAt?: string };
export type CheckRow = { id: string; input_type: string; preview: string; verdict: "safe" | "suspicious" | "scam"; score: number; feedback: string | null; created_at: string };

type Ctx = {
  user: User | null;
  checks: CheckRow[];
  loading: boolean;
  refresh: () => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthCtx = createContext<Ctx>({ user: null, checks: [], loading: true, refresh: async () => {}, signOut: async () => {} });

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [checks, setChecks] = useState<CheckRow[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const r = await fetch("/api/me", { cache: "no-store" });
      const d = await r.json();
      setUser(d.user ?? null);
      setChecks(d.checks ?? []);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  const signOut = useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setChecks([]);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void refresh();
  }, [refresh]);

  return <AuthCtx.Provider value={{ user, checks, loading, refresh, signOut }}>{children}</AuthCtx.Provider>;
}

export const useAuth = () => useContext(AuthCtx);
