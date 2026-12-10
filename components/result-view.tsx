"use client";

import {
  ArrowLeft, Ban, Check, CircleCheck, CircleMinus, Copy, Flag, Globe, Info, Languages, Mail, PhoneCall,
  Scale, Share2, ThumbsDown, ThumbsUp, TriangleAlert,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import type { CheckResult, Finding, UrlEvidence } from "@/lib/schemas";
import { Button, ButtonLink, Card, cn, Modal, SectionLabel, VERDICT_META, VerdictChip, timeAgo } from "./ui";

/* ---------- Risk gauge with count-up ---------- */
function useCountUp(target: number, ms = 900) {
  const [v, setV] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setV(target);
      return;
    }
    let raf = 0;
    const t0 = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / ms);
      setV(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, ms]);
  return v;
}

export function RiskGauge({ score, verdict }: { score: number; verdict: CheckResult["verdict"] }) {
  const v = useCountUp(score);
  const m = VERDICT_META[verdict];
  const r = 52;
  const len = Math.PI * r;
  return (
    <div className="relative w-[180px]" role="img" aria-label={`Risk score ${score} out of 100`}>
      <svg viewBox="0 0 132 74" className="w-full overflow-visible">
        <path d="M14 66 A52 52 0 0 1 118 66" fill="none" stroke="var(--hairline)" strokeWidth="10" strokeLinecap="round" />
        <path
          d="M14 66 A52 52 0 0 1 118 66"
          fill="none"
          stroke="currentColor"
          className={m.text}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={len}
          strokeDashoffset={len * (1 - v / 100)}
        />
        {[30, 70].map((t) => {
          const a = Math.PI * (1 - t / 100);
          return <line key={t} x1={66 + 40 * Math.cos(a)} y1={66 - 40 * Math.sin(a)} x2={66 + 45 * Math.cos(a)} y2={66 - 45 * Math.sin(a)} stroke="var(--muted)" strokeWidth="1" opacity="0.5" />;
        })}
      </svg>
      <div className="absolute inset-x-0 bottom-0 flex flex-col items-center">
        <span className="tabular text-32 font-semibold tracking-[-0.03em] text-ink">{v}</span>
        <span className="-mt-1 text-12 text-muted">risk / 100</span>
      </div>
    </div>
  );
}

/* ---------- Highlight flagged phrases / risky URL part ---------- */
function Highlighted({ text, phrases }: { text: string; phrases: string[] }) {
  if (!phrases.length) return <>{text}</>;
  const esc = phrases.map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).sort((a, b) => b.length - a.length);
  const parts = text.split(new RegExp(`(${esc.join("|")})`, "g"));
  return (
    <>
      {parts.map((p, i) =>
        phrases.includes(p) ? (
          <mark key={i} className="rounded-[3px] bg-highlight px-0.5 text-ink underline decoration-warn decoration-2 underline-offset-2">
            {p}
          </mark>
        ) : (
          <span key={i}>{p}</span>
        ),
      )}
    </>
  );
}

function FindingRow({ f }: { f: Finding }) {
  const Icon = f.kind === "red" ? TriangleAlert : f.kind === "green" ? CircleCheck : Info;
  return (
    <li className="flex gap-3 py-2.5">
      <Icon aria-hidden className={cn("mt-0.5 size-4 shrink-0", f.kind === "red" ? "text-danger" : f.kind === "green" ? "text-safe" : "text-muted")} strokeWidth={1.5} />
      <div>
        <p className="text-14 font-medium text-ink">
          <span className="sr-only">{f.kind === "red" ? "Warning: " : f.kind === "green" ? "Good sign: " : "Note: "}</span>
          {f.label}
        </p>
        <p className="text-14 text-muted">{f.detail}</p>
      </div>
    </li>
  );
}

function UrlBreakdown({ u }: { u: UrlEvidence }) {
  const href = u.href ?? u.input;
  const risky = u.riskyPart;
  let before = href, mid = "", after = "";
  if (risky) {
    const i = href.toLowerCase().indexOf(risky.toLowerCase());
    if (i >= 0) {
      before = href.slice(0, i);
      mid = href.slice(i, i + risky.length);
      after = href.slice(i + risky.length);
    }
  }
  return (
    <div className="flex flex-col gap-3">
      <p className="break-all rounded-control border border-hairline bg-surface-2 px-3 py-2.5 font-mono text-12 leading-relaxed text-ink-2">
        {before}
        {mid && (
          <mark className="rounded-[3px] bg-danger-soft px-0.5 font-semibold text-danger ring-1 ring-danger-line">
            {mid}
            <span className="sr-only"> (risky part)</span>
          </mark>
        )}
        {after}
      </p>
      <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-14 sm:grid-cols-4">
        <div>
          <dt className="text-12 text-muted">Real domain</dt>
          <dd className="mt-0.5 break-all font-medium text-ink">{u.registrableDomain ?? "—"}</dd>
        </div>
        <div>
          <dt className="text-12 text-muted">Domain age</dt>
          <dd className="tabular mt-0.5 font-medium text-ink">
            {u.domainAgeDays !== null ? (u.domainAgeDays < 365 ? `${u.domainAgeDays} days` : `${(u.domainAgeDays / 365).toFixed(1)} years`) : <span className="font-normal text-muted">Couldn&rsquo;t verify</span>}
          </dd>
        </div>
        <div>
          <dt className="text-12 text-muted">Registered</dt>
          <dd className="tabular mt-0.5 font-medium text-ink">{u.registeredOn ? new Date(u.registeredOn).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }) : <span className="font-normal text-muted">Unknown</span>}</dd>
        </div>
        <div>
          <dt className="text-12 text-muted">Connection</dt>
          <dd className="mt-0.5 font-medium text-ink">{u.protocol === "https" ? "Encrypted (https)" : u.protocol === "http" ? "Not encrypted" : "—"}</dd>
        </div>
      </dl>
      {u.findings.length > 0 && <ul className="divide-y divide-hairline border-t border-hairline">{u.findings.map((f, i) => <FindingRow key={i} f={f} />)}</ul>}
    </div>
  );
}

const STEP_ICONS = [Ban, PhoneCall, Flag, Scale, Check];

export function ResultView({ result, feedback: initialFeedback }: { result: CheckResult; feedback?: string | null }) {
  const m = VERDICT_META[result.verdict];
  const [feedback, setFeedback] = useState<string | null>(initialFeedback ?? null);
  const [reportOpen, setReportOpen] = useState(false);
  const [lang, setLang] = useState<"en" | "bn">("en");
  const reds = result.signals.filter((s) => s.kind === "red");
  const greens = result.signals.filter((s) => s.kind === "green");
  const ev = result.evidence;
  const hasEvidence = ev.urls.length || ev.phones.length || ev.email;
  const sourceText = result.input.content || result.extractedText;

  useEffect(() => {
    const pref = localStorage.getItem("revscam:lang");
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (pref === "bn") setLang("bn");
  }, []);

  async function share() {
    const url = window.location.href;
    const text = `Revscam: ${m.label} (risk ${result.score}/100). ${result.summary}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: "Revscam result", text, url });
        return;
      } catch {
        /* cancelled */
      }
    }
    await navigator.clipboard.writeText(`${text}\n${url}`);
    toast.success("Link and summary copied");
  }

  async function sendFeedback(v: "right" | "wrong") {
    setFeedback(v);
    const r = await fetch(`/api/checks/${result.id}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ feedback: v }) });
    if (r.ok) toast.success("Thanks, your feedback was saved");
    else toast.error((await r.json().catch(() => null))?.error?.message ?? "Couldn't save feedback");
  }

  return (
    <div className="mx-auto w-full max-w-[1120px] px-4 py-6 sm:px-6 lg:px-10 lg:py-10">
      <div className="flex items-center justify-between gap-3">
        <Link href="/" className="inline-flex h-11 items-center gap-1.5 rounded-control text-14 text-muted hover:text-ink">
          <ArrowLeft className="size-4" strokeWidth={1.5} aria-hidden /> New check
        </Link>
        <div className="flex gap-2">
          <Button variant="secondary" size="sm" onClick={share}>
            <Share2 className="size-4" strokeWidth={1.5} aria-hidden /> Share
          </Button>
          {result.action?.report_draft ? (
            <Button variant="secondary" size="sm" onClick={() => setReportOpen(true)}>
              <Flag className="size-4" strokeWidth={1.5} aria-hidden /> Report
            </Button>
          ) : null}
        </div>
      </div>

      {/* Verdict header */}
      <section aria-labelledby="verdict" className={cn("mt-4 overflow-hidden rounded-card border bg-surface shadow-1", m.line)}>
        <div className={cn("flex flex-col gap-6 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-8", m.soft)}>
          <div className="min-w-0 max-w-2xl">
            <VerdictChip verdict={result.verdict} size="md" />
            <h1 id="verdict" className="mt-4 font-display text-32 leading-tight tracking-[-0.01em] text-ink sm:text-48">
              {result.verdict === "scam" ? "This is very likely a scam." : result.verdict === "suspicious" ? "Be careful with this one." : "Nothing here looks like a scam."}
            </h1>
            <p className="mt-3 text-16 text-ink-2">{result.summary}</p>
            <p className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-12 text-muted">
              <span className="tabular">Confidence {Math.round(result.confidence * 100)}%</span>
              <span aria-hidden>·</span>
              <span>Checked {timeAgo(result.createdAt)}</span>
              <span aria-hidden>·</span>
              <span className="capitalize">{result.input.type}</span>
            </p>
          </div>
          <div className="flex shrink-0 justify-center sm:justify-end">
            <RiskGauge score={result.score} verdict={result.verdict} />
          </div>
        </div>
        {result.matchedPatterns.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 border-t border-hairline px-5 py-3 sm:px-8">
            <span className="text-12 text-muted">Matches:</span>
            {result.matchedPatterns.map((p) => (
              <span key={p} className="rounded-full border border-hairline bg-surface px-2.5 py-0.5 text-12 text-ink-2">{p}</span>
            ))}
          </div>
        )}
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <div className="flex flex-col gap-6">
          {/* Why */}
          <Card className="p-5 sm:p-6">
            <SectionLabel>Why we think this</SectionLabel>
            {reds.length + greens.length === 0 ? (
              <p className="mt-3 text-14 text-muted">No specific signals were found.</p>
            ) : (
              <ol className="mt-3 divide-y divide-hairline">
                {[...reds, ...greens].map((s, i) => (
                  <li key={i} className="flex gap-3 py-3">
                    {s.kind === "red" ? (
                      <TriangleAlert className="mt-0.5 size-4 shrink-0 text-danger" strokeWidth={1.5} aria-hidden />
                    ) : (
                      <CircleCheck className="mt-0.5 size-4 shrink-0 text-safe" strokeWidth={1.5} aria-hidden />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-14 font-medium text-ink">
                        <span className="sr-only">{s.kind === "red" ? "Red flag: " : "Good sign: "}</span>
                        {s.title}
                      </p>
                      <p className="mt-0.5 text-14 text-muted">{s.detail}</p>
                    </div>
                    <span className="hidden shrink-0 items-center gap-0.5 pt-1 sm:flex" aria-label={`Importance ${s.weight} of 5`}>
                      {[1, 2, 3, 4, 5].map((n) => (
                        <span key={n} className={cn("h-1.5 w-1.5 rounded-full", n <= s.weight ? (s.kind === "red" ? "bg-danger" : "bg-safe") : "bg-hairline")} />
                      ))}
                    </span>
                  </li>
                ))}
              </ol>
            )}
          </Card>

          {/* What was checked */}
          {sourceText && (
            <Card className="p-5 sm:p-6">
              <SectionLabel>{result.input.hadImage ? "Text we read from the screenshot" : "What you submitted"}</SectionLabel>
              <p className="mt-3 whitespace-pre-wrap break-words font-bangla text-14 leading-relaxed text-ink-2">
                <Highlighted text={sourceText} phrases={result.flaggedPhrases} />
              </p>
              {result.flaggedPhrases.length > 0 && <p className="mt-3 text-12 text-muted">Highlighted: phrases that are typical of scams.</p>}
            </Card>
          )}

          {/* Evidence */}
          <Card className="p-5 sm:p-6">
            <SectionLabel>The evidence</SectionLabel>
            <p className="mt-1 text-12 text-muted">Checked by code against public records, not guessed by AI.</p>
            {!hasEvidence && <p className="mt-4 text-14 text-muted">There were no links, phone numbers or sender addresses to check, so this result is based on the wording alone.</p>}
            <div className="mt-4 flex flex-col gap-6">
              {ev.urls.map((u, i) => (
                <div key={i}>
                  <p className="mb-2 flex items-center gap-2 text-14 font-medium text-ink"><Globe className="size-4 text-muted" strokeWidth={1.5} aria-hidden /> Link</p>
                  <UrlBreakdown u={u} />
                </div>
              ))}
              {ev.phones.map((p, i) => (
                <div key={i}>
                  <p className="mb-2 flex items-center gap-2 text-14 font-medium text-ink"><PhoneCall className="size-4 text-muted" strokeWidth={1.5} aria-hidden /> Phone number</p>
                  <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-14 sm:grid-cols-4">
                    <div><dt className="text-12 text-muted">Number</dt><dd className="tabular mt-0.5 font-medium">{p.e164 ?? p.input}</dd></div>
                    <div><dt className="text-12 text-muted">Valid</dt><dd className="mt-0.5 font-medium">{p.valid ? "Yes" : "No"}</dd></div>
                    <div><dt className="text-12 text-muted">Country</dt><dd className="mt-0.5 font-medium">{p.country ?? "—"}</dd></div>
                    <div><dt className="text-12 text-muted">Operator</dt><dd className="mt-0.5 font-medium">{p.operator ?? <span className="font-normal text-muted">Unknown</span>}</dd></div>
                  </dl>
                  <p className="mt-2 text-12 text-muted">Sender reputation: no public scam-number database is connected, so we can&rsquo;t say whether others reported this number.</p>
                  {p.findings.length > 0 && <ul className="mt-2 divide-y divide-hairline border-t border-hairline">{p.findings.map((f, j) => <FindingRow key={j} f={f} />)}</ul>}
                </div>
              ))}
              {ev.email && (
                <div>
                  <p className="mb-2 flex items-center gap-2 text-14 font-medium text-ink"><Mail className="size-4 text-muted" strokeWidth={1.5} aria-hidden /> Sender</p>
                  <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-14">
                    <div><dt className="text-12 text-muted">From</dt><dd className="mt-0.5 break-all font-medium">{ev.email.displayName ? `${ev.email.displayName} · ` : ""}{ev.email.from ?? "—"}</dd></div>
                    <div><dt className="text-12 text-muted">Reply-to</dt><dd className="mt-0.5 break-all font-medium">{ev.email.replyTo ?? "Same as sender"}</dd></div>
                  </dl>
                  {ev.email.findings.length > 0 && <ul className="mt-2 divide-y divide-hairline border-t border-hairline">{ev.email.findings.map((f, j) => <FindingRow key={j} f={f} />)}</ul>}
                </div>
              )}
            </div>
          </Card>
        </div>

        <div className="flex flex-col gap-6">
          {/* Next steps */}
          <Card className="p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <SectionLabel>What to do next</SectionLabel>
              <div role="radiogroup" aria-label="Language" className="inline-flex rounded-control border border-hairline bg-surface-2 p-0.5">
                {(["en", "bn"] as const).map((l) => (
                  <button
                    key={l}
                    role="radio"
                    aria-checked={lang === l}
                    onClick={() => setLang(l)}
                    className={cn("h-8 rounded-[6px] px-2.5 text-12 transition-colors", lang === l ? "bg-surface text-ink shadow-1 ring-1 ring-hairline" : "text-muted hover:text-ink")}
                  >
                    {l === "en" ? "English" : "বাংলা"}
                  </button>
                ))}
              </div>
            </div>
            {!result.action ? (
              <p className="mt-3 text-14 text-muted">Guidance couldn&rsquo;t be generated this time. If money or passwords are involved, stop and contact the company through its official number.</p>
            ) : lang === "bn" ? (
              <div className="mt-4 flex gap-3">
                <Languages className="mt-1 size-4 shrink-0 text-muted" strokeWidth={1.5} aria-hidden />
                <p lang="bn" className="font-bangla text-16 leading-relaxed text-ink">{result.action.bangla_explanation}</p>
              </div>
            ) : (
              <ol className="mt-3 flex flex-col gap-1">
                {result.action.next_steps.map((s, i) => {
                  const Icon = STEP_ICONS[i] ?? Check;
                  return (
                    <li key={i} className="flex gap-3 rounded-control py-2.5">
                      <span className="grid size-7 shrink-0 place-items-center rounded-full border border-hairline bg-surface-2 text-ink-2">
                        <Icon className="size-3.5" strokeWidth={1.5} aria-hidden />
                      </span>
                      <div>
                        <p className="text-14 font-medium text-ink">{s.action}</p>
                        <p className="text-14 text-muted">{s.detail}</p>
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}
            {result.action?.report_draft && (
              <Button variant="primary" className="mt-4 w-full" onClick={() => setReportOpen(true)}>
                <Flag className="size-4" strokeWidth={1.5} aria-hidden /> Draft a report
              </Button>
            )}
          </Card>

          {/* Second opinion */}
          <Card className="p-5 sm:p-6">
            <SectionLabel>Second opinion</SectionLabel>
            <div className="mt-3 flex gap-3">
              {result.audit.agrees ? (
                <CircleCheck className="mt-0.5 size-4 shrink-0 text-safe" strokeWidth={1.5} aria-hidden />
              ) : (
                <CircleMinus className="mt-0.5 size-4 shrink-0 text-warn" strokeWidth={1.5} aria-hidden />
              )}
              <div className="text-14">
                <p className="font-medium text-ink">
                  {result.audit.agrees
                    ? "A separate AI review agreed with this result."
                    : `A separate AI review adjusted the result from ${VERDICT_META[result.audit.analystVerdict].label.toLowerCase()} (${result.audit.analystScore}) to ${VERDICT_META[result.verdict].label.toLowerCase()} (${result.score}).`}
                </p>
                {result.audit.notes.length > 0 && (
                  <ul className="mt-2 flex list-disc flex-col gap-1 pl-4 text-muted">
                    {result.audit.notes.map((n, i) => <li key={i}>{n}</li>)}
                  </ul>
                )}
              </div>
            </div>
          </Card>

          {/* Feedback */}
          <Card className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
            <p className="text-14 font-medium text-ink">Was this right?</p>
            <div className="flex gap-2" role="group" aria-label="Was this result right?">
              <Button variant={feedback === "right" ? "primary" : "secondary"} size="sm" aria-pressed={feedback === "right"} onClick={() => sendFeedback("right")}>
                <ThumbsUp className="size-4" strokeWidth={1.5} aria-hidden /> Yes
              </Button>
              <Button variant={feedback === "wrong" ? "primary" : "secondary"} size="sm" aria-pressed={feedback === "wrong"} onClick={() => sendFeedback("wrong")}>
                <ThumbsDown className="size-4" strokeWidth={1.5} aria-hidden /> No
              </Button>
            </div>
          </Card>

          <p className="px-1 text-12 text-muted">
            Analysis by {result.model}. Revscam can be wrong. When money is involved, confirm through the company&rsquo;s official number.
            {!result.saved && " This result wasn't saved on the server, so its link only works in this browser tab."}
          </p>
        </div>
      </div>

      <Modal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        title="Report draft"
        description={result.action?.report_targets.length ? `Send to: ${result.action.report_targets.join(", ")}` : undefined}
        footer={
          <>
            <Button variant="secondary" onClick={() => setReportOpen(false)}>Close</Button>
            <Button
              onClick={async () => {
                await navigator.clipboard.writeText(result.action?.report_draft ?? "");
                toast.success("Report copied");
              }}
            >
              <Copy className="size-4" strokeWidth={1.5} aria-hidden /> Copy report
            </Button>
          </>
        }
      >
        <pre className="max-h-[50vh] overflow-auto whitespace-pre-wrap rounded-control border border-hairline bg-surface-2 p-4 font-sans text-14 leading-relaxed text-ink-2">
          {result.action?.report_draft}
        </pre>
      </Modal>
    </div>
  );
}

export function ResultSkeleton() {
  return (
    <div className="mx-auto w-full max-w-[1120px] px-4 py-6 sm:px-6 lg:px-10 lg:py-10" aria-busy="true" aria-label="Loading result">
      <div className="h-11" />
      <div className="mt-4 rounded-card border border-hairline bg-surface p-8">
        <div className="shimmer h-8 w-32 rounded-full" />
        <div className="shimmer mt-5 h-10 w-3/4 rounded-control" />
        <div className="shimmer mt-3 h-5 w-1/2 rounded-control" />
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-[7fr_5fr]">
        <div className="shimmer h-64 rounded-card" />
        <div className="shimmer h-64 rounded-card" />
      </div>
    </div>
  );
}

export function NotFoundResult() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-start gap-4 px-4 py-20">
      <h1 className="font-display text-32">We can&rsquo;t find that result</h1>
      <p className="text-14 text-muted">It may have been deleted, or the link is incomplete.</p>
      <ButtonLink href="/" variant="primary">Check something new</ButtonLink>
    </div>
  );
}
