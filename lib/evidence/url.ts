import { parse } from "tldts";
import type { Finding, UrlEvidence } from "@/lib/schemas";
import { lookupDomain } from "./rdap";

/** Official domains of brands that scammers often imitate (global + Bangladesh). */
const BRANDS: Record<string, string[]> = {
  paypal: ["paypal.com"],
  bkash: ["bkash.com"],
  nagad: ["nagad.com.bd"],
  rocket: ["dutchbanglabank.com"],
  dutchbangla: ["dutchbanglabank.com"],
  pubali: ["pubalibangla.com"],
  sonali: ["sonalibank.com.bd"],
  brac: ["bracbank.com"],
  facebook: ["facebook.com", "fb.com", "meta.com"],
  whatsapp: ["whatsapp.com"],
  instagram: ["instagram.com"],
  google: ["google.com", "gmail.com", "youtube.com"],
  apple: ["apple.com", "icloud.com"],
  microsoft: ["microsoft.com", "live.com", "office.com", "outlook.com"],
  netflix: ["netflix.com"],
  amazon: ["amazon.com"],
  daraz: ["daraz.com.bd"],
  pathao: ["pathao.com"],
  foodpanda: ["foodpanda.com.bd"],
  dhl: ["dhl.com"],
  fedex: ["fedex.com"],
  binance: ["binance.com"],
  grameenphone: ["grameenphone.com"],
  robi: ["robi.com.bd"],
  banglalink: ["banglalink.net"],
};

const SHORTENERS = new Set([
  "bit.ly", "tinyurl.com", "t.co", "goo.gl", "ow.ly", "is.gd", "buff.ly", "cutt.ly", "rebrand.ly",
  "shorturl.at", "rb.gy", "tiny.cc", "s.id", "t.ly", "v.gd",
]);

const RISKY_TLDS = new Set([
  "xyz", "top", "click", "icu", "buzz", "monster", "rest", "cfd", "sbs", "cyou", "lol", "quest",
  "zip", "mov", "gq", "tk", "ml", "cf", "ga", "work", "support", "live", "shop", "online", "site",
]);

const LURE_WORDS = ["login", "verify", "secure", "account", "update", "bonus", "gift", "prize", "wallet", "otp", "kyc", "refund", "claim", "reward"];

function levenshtein(a: string, b: string): number {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return dp[a.length][b.length];
}

/** Undo common look-alike swaps: paypa1 -> paypal, g00gle -> google */
function deLeet(s: string) {
  return s.replace(/0/g, "o").replace(/1/g, "l").replace(/3/g, "e").replace(/5/g, "s").replace(/rn/g, "m").replace(/vv/g, "w");
}

export function normaliseUrl(raw: string): string {
  const s = raw.trim().replace(/[)\].,;'"]+$/, "");
  return /^[a-z][a-z0-9+.-]*:\/\//i.test(s) ? s : `http://${s}`;
}

export function analyseUrlStatic(raw: string): UrlEvidence {
  const findings: Finding[] = [];
  let u: URL | null = null;
  try {
    u = new URL(normaliseUrl(raw));
  } catch {
    /* handled below */
  }
  const base: UrlEvidence = {
    input: raw, href: null, protocol: null, hostname: null, registrableDomain: null, subdomain: null,
    tld: null, path: "", riskyPart: null, domainAgeDays: null, registeredOn: null, registrar: null,
    rdapChecked: false, findings,
  };
  if (!u) {
    findings.push({ kind: "info", label: "Not a valid web address", detail: "We couldn't read this as a link, so only the text was analysed." });
    return base;
  }

  const p = parse(u.hostname);
  const host = u.hostname.toLowerCase();
  const domain = (p.domain ?? host).toLowerCase();
  const label = (p.domainWithoutSuffix ?? domain).toLowerCase();
  const sub = p.subdomain ?? "";
  const ev: UrlEvidence = {
    ...base,
    href: u.href,
    protocol: u.protocol.replace(":", ""),
    hostname: host,
    registrableDomain: p.isIp ? host : domain,
    subdomain: sub || null,
    tld: p.publicSuffix ?? null,
    path: u.pathname + u.search,
  };
  const markRisky = (part: string) => { if (!ev.riskyPart) ev.riskyPart = part; };

  if (p.isIp) {
    findings.push({ kind: "red", label: "Uses a raw IP address", detail: "Real companies use a named website, not a bare number address." });
    markRisky(host);
  }
  if (u.protocol === "http:" && /^https?:\/\//i.test(raw.trim())) {
    findings.push({ kind: "red", label: "Not encrypted (http)", detail: "The link doesn't use HTTPS, so anything you type could be read in transit." });
  }
  if (host.includes("xn--")) {
    findings.push({ kind: "red", label: "Disguised characters", detail: "The address uses special characters that can make a fake site look like a real one." });
    markRisky(host);
  }
  if (u.username || raw.includes("@")) {
    if (u.username) {
      findings.push({ kind: "red", label: "Hidden destination (@ trick)", detail: `Everything before “@” is ignored. This actually goes to ${host}.` });
      markRisky(u.username);
    }
  }
  if (SHORTENERS.has(domain)) {
    findings.push({ kind: "red", label: "Shortened link", detail: "Short links hide where they really go. Scam messages use them often." });
    markRisky(domain);
  }
  if (p.publicSuffix && RISKY_TLDS.has(p.publicSuffix.split(".").pop()!)) {
    findings.push({ kind: "red", label: `Uncommon ending (.${p.publicSuffix})`, detail: "This domain ending is cheap to register and common in scam campaigns." });
    markRisky(`.${p.publicSuffix}`);
  }
  if (sub.split(".").filter(Boolean).length >= 3) {
    findings.push({ kind: "red", label: "Unusually deep address", detail: "Many dots before the real domain can push the real name out of view on a phone." });
  }

  // Brand impersonation
  const officialHit = Object.values(BRANDS).flat().some((d) => domain === d);
  if (officialHit) {
    findings.push({ kind: "green", label: "Official domain", detail: `${domain} is the known official website of this brand.` });
  } else {
    const haystack = `${sub}.${label}.${u.pathname}`.toLowerCase();
    const cleanLabel = deLeet(label);
    for (const [brand, domains] of Object.entries(BRANDS)) {
      const officialLabels = domains.map((d) => parse(d).domainWithoutSuffix ?? d);
      const inName = haystack.includes(brand) || cleanLabel.includes(brand);
      const lookalike = officialLabels.some((ol) => label !== ol && ol.length >= 4 && (levenshtein(label, ol) <= 2 || cleanLabel === ol));
      if (inName || lookalike) {
        findings.push({
          kind: "red",
          label: `Imitates ${brand.charAt(0).toUpperCase() + brand.slice(1)}`,
          detail: `The address mentions or resembles ${brand}, but the real site is ${domains[0]}. This one is ${domain}.`,
        });
        // Impersonation is the most important thing to highlight, so it wins over the TLD
        ev.riskyPart = lookalike || !haystack.includes(brand) ? domain : sub.includes(brand) ? sub : brand;
        break;
      }
    }
  }

  const lure = LURE_WORDS.filter((w) => `${host}${u.pathname}`.toLowerCase().includes(w));
  if (lure.length && !officialHit) {
    findings.push({ kind: "red", label: "Pressure words in the address", detail: `The link contains “${lure.slice(0, 3).join("”, “")}”, which phishing pages use to look official.` });
    markRisky(lure[0]);
  }
  if (u.href.length > 120) {
    findings.push({ kind: "info", label: "Very long link", detail: "Long links can hide the real destination in the middle." });
  }
  return ev;
}

export async function analyseUrl(raw: string): Promise<UrlEvidence> {
  const ev = analyseUrlStatic(raw);
  if (!ev.registrableDomain || ev.findings.some((f) => f.label === "Uses a raw IP address")) return ev;
  const info = await lookupDomain(ev.registrableDomain);
  ev.rdapChecked = info !== null;
  if (info) {
    ev.registeredOn = info.registeredOn;
    ev.domainAgeDays = info.ageDays;
    ev.registrar = info.registrar;
    if (info.ageDays !== null) {
      if (info.ageDays < 30) {
        ev.findings.unshift({ kind: "red", label: "Brand-new website", detail: `${ev.registrableDomain} was registered ${info.ageDays} day${info.ageDays === 1 ? "" : "s"} ago. Most scam sites are less than a month old.` });
        if (!ev.riskyPart) ev.riskyPart = ev.registrableDomain;
      } else if (info.ageDays < 180) {
        ev.findings.push({ kind: "info", label: "Fairly new website", detail: `${ev.registrableDomain} was registered about ${Math.round(info.ageDays / 30)} months ago.` });
      } else {
        ev.findings.push({ kind: "green", label: "Established domain", detail: `${ev.registrableDomain} has existed for about ${(info.ageDays / 365).toFixed(1)} years.` });
      }
    }
  }
  return ev;
}
