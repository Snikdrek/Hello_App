"use client";

import { useEffect, useState } from "react";
import { NotFoundResult, ResultSkeleton, ResultView } from "./result-view";
import type { CheckResult } from "@/lib/schemas";

export function ResultLoader({ id }: { id: string }) {
  const [state, setState] = useState<{ result: CheckResult; feedback: string | null } | "loading" | "missing">("loading");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const r = await fetch(`/api/checks/${id}`, { cache: "no-store" });
        if (r.ok) {
          const d = await r.json();
          if (!cancelled) setState({ result: d.result, feedback: d.feedback });
          return;
        }
      } catch {
        /* fall through to local copy */
      }
      const local = sessionStorage.getItem(`revscam:${id}`);
      if (!cancelled) setState(local ? { result: JSON.parse(local), feedback: null } : "missing");
    })();
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (state === "loading") return <ResultSkeleton />;
  if (state === "missing") return <NotFoundResult />;
  return <ResultView result={state.result} feedback={state.feedback} />;
}
