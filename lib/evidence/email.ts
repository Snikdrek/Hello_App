import { parse } from "tldts";
import type { EmailEvidence, Finding } from "@/lib/schemas";
import { lookupDomain } from "./rdap";

const FREE_MAIL = new Set(["gmail.com", "yahoo.com", "outlook.com", "hotmail.com", "live.com", "proton.me", "protonmail.com", "icloud.com", "aol.com", "mail.com", "gmx.com", "yandex.com"]);
const ORG_WORDS = /\b(bank|bkash|nagad|support|security|paypal|amazon|microsoft|apple|google|facebook|meta|netflix|customer service|helpdesk|admin|hr|recruit|dhl|fedex|courier|daraz|tax|nbr|police|government)\b/i;

function header(text: string, name: string): string | null {
  const m = text.match(new RegExp(`^\\s*${name}\\s*:\\s*(.+)$`, "im"));
  return m ? m[1].trim() : null;
}

function addr(v: string | null): { name: string | null; email: string | null } {
  if (!v) return { name: null, email: null };
  const m = v.match(/^(.*?)<\s*([^>]+)\s*>/);
  if (m) return { name: m[1].replace(/["']/g, "").trim() || null, email: m[2].trim().toLowerCase() };
  const e = v.match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/);
  return { name: null, email: e ? e[0].toLowerCase() : null };
}

export async function analyseEmail(text: string): Promise<EmailEvidence | null> {
  const fromRaw = header(text, "From") ?? (text.match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/)?.[0] ?? null);
  if (!fromRaw) return null;
  const from = addr(fromRaw);
  const replyTo = addr(header(text, "Reply-To")).email;
  const findings: Finding[] = [];
  const fromDomain = from.email ? (parse(from.email.split("@")[1]).domain ?? from.email.split("@")[1]) : null;

  if (fromDomain && FREE_MAIL.has(fromDomain) && from.name && ORG_WORDS.test(from.name)) {
    findings.push({ kind: "red", label: "Company name, free email address", detail: `It says it's from “${from.name}”, but it was sent from a free ${fromDomain} account. Real companies use their own domain.` });
  }
  if (replyTo && fromDomain) {
    const rd = parse(replyTo.split("@")[1]).domain;
    if (rd && rd !== fromDomain) {
      findings.push({ kind: "red", label: "Replies go somewhere else", detail: `Your reply would go to ${replyTo}, not to ${from.email}.` });
    }
  }
  let domainAgeDays: number | null = null;
  if (fromDomain && !FREE_MAIL.has(fromDomain)) {
    const info = await lookupDomain(fromDomain);
    domainAgeDays = info?.ageDays ?? null;
    if (domainAgeDays !== null && domainAgeDays < 60) {
      findings.push({ kind: "red", label: "Sender domain is brand-new", detail: `${fromDomain} was registered ${domainAgeDays} days ago.` });
    } else if (domainAgeDays !== null && domainAgeDays > 365) {
      findings.push({ kind: "green", label: "Established sender domain", detail: `${fromDomain} has existed for over ${Math.floor(domainAgeDays / 365)} year(s).` });
    }
  }
  return { from: from.email, fromDomain, displayName: from.name, replyTo, domainAgeDays, findings };
}
