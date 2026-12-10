import type { Evidence, InputType } from "@/lib/schemas";
import { analyseEmail } from "./email";
import { analysePhone } from "./phone";
import { analyseUrl } from "./url";

const URL_RE = /\b((?:https?:\/\/|www\.)[^\s<>"']+|[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:com|net|org|xyz|top|info|bd|io|co|me|app|site|online|shop|click|live|link|ly|cc|in|us|uk|tk|ml|ga|cf|gq|icu|buzz)(?:\/[^\s<>"']*)?)/gi;
const PHONE_RE = /(?:\+?880[\s-]?|\b0)1[3-9]\d{2}[\s-]?\d{3}[\s-]?\d{3}\b|\+\d{1,3}[\s-]?\d[\d\s-]{6,13}\d/g;

export function extractUrls(text: string): string[] {
  const found = (text.match(URL_RE) ?? []).filter((u) => !u.includes("@"));
  return [...new Set(found.map((u) => u.replace(/[)\].,;:!?'"]+$/, "")))].slice(0, 4);
}

export function extractPhones(text: string): string[] {
  return [...new Set((text.match(PHONE_RE) ?? []).map((p) => p.trim()))].slice(0, 3);
}

export async function gatherEvidence(type: InputType, text: string, extra?: { urls?: string[]; phones?: string[] }): Promise<Evidence> {
  const urls = type === "link" ? [text.trim().split(/\s+/)[0]] : extractUrls(text);
  const phones = type === "phone" ? [text.trim()] : extractPhones(text);
  for (const u of extra?.urls ?? []) if (!urls.includes(u)) urls.push(u);
  for (const p of extra?.phones ?? []) if (!phones.includes(p)) phones.push(p);

  const [urlEv, email] = await Promise.all([
    Promise.all(urls.slice(0, 4).map((u) => analyseUrl(u))),
    type === "email" ? analyseEmail(text) : Promise.resolve(null),
  ]);
  return { urls: urlEv, phones: phones.slice(0, 3).map(analysePhone), email };
}

/** Compact, factual summary of the evidence for the model prompt. */
export function evidenceForPrompt(ev: Evidence): string {
  const lines: string[] = [];
  for (const u of ev.urls) {
    lines.push(`URL ${u.input} → domain ${u.registrableDomain ?? "?"}; age: ${u.domainAgeDays ?? "unknown"} days${u.registrar ? `; registrar ${u.registrar}` : ""}`);
    for (const f of u.findings) lines.push(`  - [${f.kind}] ${f.label}: ${f.detail}`);
  }
  for (const p of ev.phones) {
    lines.push(`Phone ${p.input} → valid ${p.valid}; country ${p.country ?? "?"}; type ${p.type ?? "?"}; operator ${p.operator ?? "?"}`);
    for (const f of p.findings) lines.push(`  - [${f.kind}] ${f.label}: ${f.detail}`);
  }
  if (ev.email) {
    lines.push(`Email from ${ev.email.from ?? "?"} (name: ${ev.email.displayName ?? "-"}), reply-to ${ev.email.replyTo ?? "-"}, sender domain age ${ev.email.domainAgeDays ?? "unknown"} days`);
    for (const f of ev.email.findings) lines.push(`  - [${f.kind}] ${f.label}: ${f.detail}`);
  }
  return lines.length ? lines.join("\n") : "No links, phone numbers or sender details were found to check.";
}
