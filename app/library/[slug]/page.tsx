import { ArrowLeft, CircleCheck, TriangleAlert } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ButtonLink } from "@/components/ui";
import { ARTICLES, getArticle } from "@/lib/library";

export function generateStaticParams() {
  return ARTICLES.map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const a = getArticle((await params).slug);
  return { title: a?.title ?? "Scam library" };
}

export default async function ArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const a = getArticle((await params).slug);
  if (!a) notFound();
  return (
    <article className="mx-auto w-full max-w-[720px] px-4 py-8 sm:px-6 lg:py-14">
      <Link href="/library" className="inline-flex h-11 items-center gap-1.5 text-14 text-muted hover:text-ink">
        <ArrowLeft className="size-4" strokeWidth={1.5} aria-hidden /> Scam library
      </Link>
      <p className="mt-4 text-12 font-medium uppercase tracking-[0.08em] text-accent">{a.category} · {a.readMins} min read</p>
      <h1 className="mt-3 font-display text-32 leading-tight tracking-[-0.01em] sm:text-48">{a.title}</h1>
      <p className="mt-4 text-20 leading-relaxed text-ink-2">{a.dek}</p>

      <div className="mt-8 flex flex-col gap-4 text-16 leading-relaxed text-ink-2">
        {a.body.map((p, i) => <p key={i}>{p}</p>)}
      </div>

      <figure className="mt-8 rounded-card border border-hairline bg-surface-2 p-5">
        <figcaption className="text-12 text-muted">What it looks like</figcaption>
        <blockquote className="mt-2 font-mono text-14 leading-relaxed text-ink">&ldquo;{a.example}&rdquo;</blockquote>
      </figure>

      <section className="mt-10" aria-labelledby="signs">
        <h2 id="signs" className="text-20 font-semibold tracking-[-0.01em]">Warning signs</h2>
        <ul className="mt-3 divide-y divide-hairline border-y border-hairline">
          {a.signs.map((s) => (
            <li key={s} className="flex gap-3 py-3 text-14 text-ink-2">
              <TriangleAlert className="mt-0.5 size-4 shrink-0 text-warn" strokeWidth={1.5} aria-hidden /> {s}
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-10" aria-labelledby="todo">
        <h2 id="todo" className="text-20 font-semibold tracking-[-0.01em]">What to do</h2>
        <ul className="mt-3 divide-y divide-hairline border-y border-hairline">
          {a.todo.map((s) => (
            <li key={s} className="flex gap-3 py-3 text-14 text-ink-2">
              <CircleCheck className="mt-0.5 size-4 shrink-0 text-safe" strokeWidth={1.5} aria-hidden /> {s}
            </li>
          ))}
        </ul>
      </section>

      <div className="mt-10 flex flex-col gap-3 rounded-card border border-hairline bg-surface p-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-14 text-ink">Got a message like this?</p>
        <ButtonLink href="/check" variant="primary">Check it now</ButtonLink>
      </div>
    </article>
  );
}
