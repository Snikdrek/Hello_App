"use client";

import { ChevronRight, History, LogIn, Search, ScanSearch } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useAuth } from "@/components/auth";
import { ButtonLink, Card, cn, EmptyState, Input, Skeleton, timeAgo, VerdictChip } from "@/components/ui";
import type { Verdict } from "@/lib/schemas";

const FILTERS: { v: "all" | Verdict; label: string }[] = [
  { v: "all", label: "All" },
  { v: "scam", label: "Likely scam" },
  { v: "suspicious", label: "Suspicious" },
  { v: "safe", label: "Looks safe" },
];

export default function HistoryPage() {
  const { user, checks, loading } = useAuth();
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<"all" | Verdict>("all");

  const rows = useMemo(
    () =>
      checks.filter(
        (c) => (filter === "all" || c.verdict === filter) && (!q || c.preview.toLowerCase().includes(q.toLowerCase()) || c.input_type.includes(q.toLowerCase())),
      ),
    [checks, q, filter],
  );
  const counts = useMemo(() => {
    const c = { scam: 0, suspicious: 0, safe: 0 };
    for (const r of checks) c[r.verdict]++;
    return c;
  }, [checks]);

  return (
    <div className="mx-auto w-full max-w-[1120px] px-4 py-8 sm:px-6 lg:px-10 lg:py-12">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-32 tracking-[-0.01em] sm:text-48">{user ? `${user.name.split(" ")[0]}'s dashboard` : "Dashboard"}</h1>
          <p className="mt-1 text-14 text-muted">Every check you run while signed in is saved here.</p>
        </div>
        {user && (
          <ButtonLink href="/check" variant="primary">
            <ScanSearch className="size-4" strokeWidth={1.5} aria-hidden /> New check
          </ButtonLink>
        )}
      </div>

      {loading ? (
        <div className="mt-8 flex flex-col gap-3">
          <Skeleton className="h-20" />
          <Skeleton className="h-12" />
          <Skeleton className="h-12" />
          <Skeleton className="h-12" />
        </div>
      ) : !user ? (
        <div className="mt-8">
          <EmptyState
            icon={LogIn}
            title="Sign in to keep your history"
            body="Checks work without an account. Sign in to save them here, filter them and come back to any result later."
            action={
              <div className="flex gap-2">
                <ButtonLink href="/login?next=/history" variant="primary">Sign in</ButtonLink>
                <ButtonLink href="/signup?next=/history" variant="secondary">Create account</ButtonLink>
              </div>
            }
          />
        </div>
      ) : (
        <>
          {/* Counts from your own checks */}
          <dl className="mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-card border border-hairline bg-hairline sm:grid-cols-4">
            {[
              { label: "Checks", value: checks.length, cls: "text-ink" },
              { label: "Likely scams", value: counts.scam, cls: "text-danger" },
              { label: "Suspicious", value: counts.suspicious, cls: "text-warn" },
              { label: "Looked safe", value: counts.safe, cls: "text-safe" },
            ].map((s) => (
              <div key={s.label} className="bg-surface px-5 py-4">
                <dt className="text-12 text-muted">{s.label}</dt>
                <dd className={cn("tabular mt-1 text-24 font-semibold tracking-[-0.02em]", s.cls)}>{s.value}</dd>
              </div>
            ))}
          </dl>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative sm:w-72">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" strokeWidth={1.5} aria-hidden />
              <label htmlFor="search" className="sr-only">Search your checks</label>
              <Input id="search" placeholder="Search your checks" value={q} onChange={(e) => setQ(e.target.value)} className="pl-9" />
            </div>
            <div role="radiogroup" aria-label="Filter by verdict" className="-mx-1 flex gap-1 overflow-x-auto px-1 [scrollbar-width:none]">
              {FILTERS.map((f) => (
                <button
                  key={f.v}
                  role="radio"
                  aria-checked={filter === f.v}
                  onClick={() => setFilter(f.v)}
                  className={cn(
                    "h-11 shrink-0 rounded-control px-3 text-14 transition-colors",
                    filter === f.v ? "bg-surface text-ink font-medium shadow-1 ring-1 ring-hairline-strong" : "text-muted hover:bg-surface-2 hover:text-ink",
                  )}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {checks.length === 0 ? (
            <div className="mt-6">
              <EmptyState icon={History} title="No checks yet" body="When you check a link, message or screenshot, it will show up here." action={<ButtonLink href="/check" variant="primary">Run your first check</ButtonLink>} />
            </div>
          ) : rows.length === 0 ? (
            <div className="mt-6">
              <EmptyState icon={Search} title="No matches" body="Try a different search or filter." />
            </div>
          ) : (
            <>
              {/* Desktop table */}
              <Card className="mt-6 hidden overflow-hidden md:block">
                <table className="w-full text-left text-14">
                  <thead className="border-b border-hairline bg-surface-2/60 text-12 text-muted">
                    <tr>
                      <th scope="col" className="px-5 py-3 font-medium">Verdict</th>
                      <th scope="col" className="px-5 py-3 font-medium">Content</th>
                      <th scope="col" className="px-5 py-3 font-medium">Type</th>
                      <th scope="col" className="px-5 py-3 text-right font-medium">Risk</th>
                      <th scope="col" className="px-5 py-3 text-right font-medium">Checked</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-hairline">
                    {rows.map((r) => (
                      <tr key={r.id} className="group relative transition-colors hover:bg-surface-2/60">
                        <td className="px-5 py-3.5"><VerdictChip verdict={r.verdict} /></td>
                        <td className="max-w-[420px] px-5 py-3.5">
                          <Link href={`/result/${r.id}`} className="block truncate text-ink after:absolute after:inset-0 after:content-['']">
                            {r.preview}
                          </Link>
                        </td>
                        <td className="px-5 py-3.5 capitalize text-muted">{r.input_type}</td>
                        <td className="tabular px-5 py-3.5 text-right font-medium">{r.score}</td>
                        <td className="whitespace-nowrap px-5 py-3.5 text-right text-muted">{timeAgo(r.created_at)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </Card>

              {/* Mobile list */}
              <ul className="mt-6 divide-y divide-hairline overflow-hidden rounded-card border border-hairline bg-surface md:hidden">
                {rows.map((r) => (
                  <li key={r.id}>
                    <Link href={`/result/${r.id}`} className="flex min-h-16 items-center gap-3 px-4 py-3 active:bg-surface-2">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <VerdictChip verdict={r.verdict} />
                          <span className="tabular text-12 text-muted">{r.score}/100</span>
                        </div>
                        <p className="mt-1.5 truncate text-14 text-ink">{r.preview}</p>
                        <p className="mt-0.5 text-12 capitalize text-muted">{r.input_type} · {timeAgo(r.created_at)}</p>
                      </div>
                      <ChevronRight className="size-4 shrink-0 text-muted" strokeWidth={1.5} aria-hidden />
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          )}
        </>
      )}
    </div>
  );
}
