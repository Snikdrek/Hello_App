import { ArrowUpRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { ARTICLES } from "@/lib/library";

export const metadata: Metadata = { title: "Scam library" };

export default function LibraryPage() {
  const [lead, ...rest] = ARTICLES;
  return (
    <div className="mx-auto w-full max-w-[1120px] px-4 py-8 sm:px-6 lg:px-10 lg:py-12">
      <h1 className="font-display text-32 tracking-[-0.01em] sm:text-48">Scam library</h1>
      <p className="mt-2 max-w-xl text-14 text-muted">How the most common scams in Bangladesh and online work, the signs to look for, and what to do.</p>

      <Link href={`/library/${lead.slug}`} className="group mt-8 grid overflow-hidden rounded-card border border-hairline bg-surface shadow-1 transition-colors hover:border-hairline-strong lg:grid-cols-[5fr_7fr]">
        <div className="flex flex-col justify-between gap-6 p-6 sm:p-8">
          <div>
            <p className="text-12 font-medium uppercase tracking-[0.08em] text-accent">{lead.category}</p>
            <h2 className="mt-3 font-display text-32 leading-tight tracking-[-0.01em] text-ink">{lead.title}</h2>
            <p className="mt-3 text-14 text-muted">{lead.dek}</p>
          </div>
          <span className="inline-flex items-center gap-1 text-14 font-medium text-ink">
            Read · {lead.readMins} min <ArrowUpRight className="size-4 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" strokeWidth={1.5} aria-hidden />
          </span>
        </div>
        <div className="border-t border-hairline bg-surface-2 p-6 sm:p-8 lg:border-l lg:border-t-0">
          <p className="text-12 text-muted">Example</p>
          <p className="mt-2 font-mono text-14 leading-relaxed text-ink-2">&ldquo;{lead.example}&rdquo;</p>
        </div>
      </Link>

      <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {rest.map((a) => (
          <li key={a.slug}>
            <Link href={`/library/${a.slug}`} className="group flex h-full flex-col rounded-card border border-hairline bg-surface p-5 shadow-1 transition-colors hover:border-hairline-strong">
              <p className="text-12 font-medium uppercase tracking-[0.08em] text-accent">{a.category}</p>
              <h2 className="mt-2 text-20 font-semibold leading-snug tracking-[-0.01em] text-ink">{a.title}</h2>
              <p className="mt-2 flex-1 text-14 text-muted">{a.dek}</p>
              <span className="mt-5 inline-flex items-center gap-1 text-12 text-muted group-hover:text-ink">
                {a.readMins} min read <ArrowUpRight className="size-3.5" strokeWidth={1.5} aria-hidden />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
