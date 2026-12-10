import { ArrowUpRight, Lock } from "lucide-react";
import Link from "next/link";
import { CheckForm } from "@/components/check-form";
import { SAMPLES } from "@/lib/examples";
import { ARTICLES } from "@/lib/library";

const STEPS = [
  { n: "01", title: "Paste what you received", body: "A link, a message, an email, a phone number or a screenshot. English or Bangla." },
  { n: "02", title: "We check it two ways", body: "Code checks the facts (domain age, look-alike addresses, number format). An AI reads the content, and a second AI pass reviews that reading." },
  { n: "03", title: "You get a clear answer", body: "A verdict with a risk score, the reasons behind it, and what to do next, in English and Bangla." },
];

export default function Home() {
  return (
    <div className="mx-auto w-full max-w-[1120px] px-4 sm:px-6 lg:px-10">
      {/* Hero: asymmetric, headline left, check card right */}
      <section className="grid gap-8 pt-8 pb-14 sm:pt-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-14 lg:pt-20 lg:pb-24">
        <div className="flex flex-col justify-center">
          <p className="text-12 font-medium uppercase tracking-[0.08em] text-accent">Scam checker</p>
          <h1 className="mt-4 font-display text-48 tracking-[-0.02em] text-ink sm:text-64">
            Not sure about it?
            <br />
            <span className="italic text-ink-2">Check before you click.</span>
          </h1>
          <p className="mt-5 max-w-md text-16 text-ink-2">
            Revscam looks at a link, message, email, number or screenshot and tells you if it&rsquo;s likely a scam, how sure it is, and why.
          </p>
          <ul className="mt-6 flex flex-col gap-2 text-14 text-muted">
            <li className="flex items-center gap-2"><span aria-hidden className="h-px w-4 bg-hairline-strong" /> Free, no account needed</li>
            <li className="flex items-center gap-2"><span aria-hidden className="h-px w-4 bg-hairline-strong" /> Works with Bangla messages</li>
            <li className="flex items-center gap-2"><span aria-hidden className="h-px w-4 bg-hairline-strong" /> Sign in to keep a history of your checks</li>
          </ul>
        </div>
        <div id="check" className="self-center rounded-card border border-hairline bg-surface p-4 shadow-2 sm:p-6">
          <CheckForm />
        </div>
      </section>

      {/* How it works */}
      <section aria-labelledby="how" className="border-t border-hairline py-14 lg:py-20">
        <div className="grid gap-10 xl:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]">
          <div>
            <h2 id="how" className="font-display text-32 tracking-[-0.01em] sm:text-48">How it works</h2>
            <p className="mt-3 max-w-xs text-14 text-muted">Facts are checked by code, never guessed. When something can&rsquo;t be verified, we say so.</p>
          </div>
          <ol className="grid gap-px overflow-hidden rounded-card border border-hairline bg-hairline sm:grid-cols-3">
            {STEPS.map((s) => (
              <li key={s.n} className="flex flex-col gap-3 bg-surface p-5 sm:p-6">
                <span className="font-mono text-12 text-accent tabular">{s.n}</span>
                <h3 className="text-16 font-semibold tracking-[-0.01em] text-ink">{s.title}</h3>
                <p className="text-14 text-muted">{s.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Common scams to try */}
      <section aria-labelledby="examples" className="border-t border-hairline py-14 lg:py-20">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 id="examples" className="font-display text-32 tracking-[-0.01em] sm:text-48">Common scams right now</h2>
            <p className="mt-2 max-w-lg text-14 text-muted">Real-world patterns. Open one to run a live check on it.</p>
          </div>
          <Link href="/library" className="inline-flex h-11 items-center gap-1 text-14 font-medium text-accent hover:underline underline-offset-4">
            Read the scam library <ArrowUpRight className="size-4" strokeWidth={1.5} aria-hidden />
          </Link>
        </div>
        <ul className="mt-8 divide-y divide-hairline rounded-card border border-hairline bg-surface">
          {SAMPLES.map((s) => (
            <li key={s.slug}>
              <Link href={`/check?sample=${s.slug}`} className="group flex min-h-16 items-center gap-4 px-4 py-4 transition-colors hover:bg-surface-2 sm:px-6">
                <span className="w-28 shrink-0 text-12 text-muted sm:w-36">{s.kind}</span>
                <span className="min-w-0 flex-1">
                  <span className="block text-14 font-medium text-ink">{s.title}</span>
                  <span className="mt-0.5 block truncate font-mono text-12 text-muted">{s.text}</span>
                </span>
                <ArrowUpRight className="size-4 shrink-0 text-muted transition-colors group-hover:text-ink" strokeWidth={1.5} aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* Privacy */}
      <section aria-labelledby="privacy" className="border-t border-hairline py-14 lg:py-20">
        <div className="grid gap-8 xl:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]">
          <div className="flex items-start gap-3">
            <Lock className="mt-2 size-5 text-accent" strokeWidth={1.5} aria-hidden />
            <h2 id="privacy" className="font-display text-32 tracking-[-0.01em] sm:text-48">Your privacy</h2>
          </div>
          <div className="grid gap-6 text-14 text-ink-2 sm:grid-cols-2">
            <p>
              <span className="font-medium text-ink">What leaves your device.</span> The text or screenshot you submit is sent to Google&rsquo;s Gemini API to be analysed. Links are looked up in public domain registration records (RDAP). We never contact the sender.
            </p>
            <p>
              <span className="font-medium text-ink">What we keep.</span> Each result is saved so you can reopen or share it by its link. If you&rsquo;re signed in, it appears in your dashboard, and you can delete it, or your whole account, at any time in Settings.
            </p>
            <p>
              <span className="font-medium text-ink">What you shouldn&rsquo;t paste.</span> Passwords, PINs, OTP codes or card numbers. Revscam never needs them, and nor does any real bank.
            </p>
            <p>
              <span className="font-medium text-ink">How sure we are.</span> Revscam is an assistant, not a guarantee. Treat a &ldquo;safe&rdquo; result as a second opinion, and when money is involved, contact the company through its official number.
            </p>
          </div>
        </div>
      </section>

      <footer className="flex flex-col gap-6 border-t border-hairline py-10 text-14 text-muted sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="font-semibold text-ink">Revscam</p>
          <p className="mt-1 max-w-xs">Built for Byte City AI Hackathon, RUET CSE Fest 2K27.</p>
        </div>
        <nav aria-label="Footer" className="grid grid-cols-2 gap-x-10 gap-y-2 sm:grid-cols-3">
          <Link href="/check" className="hover:text-ink">Check something</Link>
          <Link href="/history" className="hover:text-ink">Dashboard</Link>
          <Link href="/library" className="hover:text-ink">Scam library</Link>
          {ARTICLES.slice(0, 3).map((a) => (
            <Link key={a.slug} href={`/library/${a.slug}`} className="hover:text-ink">{a.category}</Link>
          ))}
        </nav>
        <p className="text-12">In an emergency in Bangladesh, call 999.</p>
      </footer>
    </div>
  );
}
