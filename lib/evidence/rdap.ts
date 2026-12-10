/**
 * Domain registration lookup over RDAP (the official successor to WHOIS).
 * Tries rdap.org (which redirects to the right registry), then falls back to
 * the IANA bootstrap registry to find the TLD's RDAP server directly.
 * Returns null when the registry can't be reached or doesn't publish the date,
 * so the UI says "couldn't verify" instead of guessing.
 */
export type DomainInfo = { registeredOn: string | null; ageDays: number | null; registrar: string | null };

type RdapEvent = { eventAction?: string; eventDate?: string };
type RdapEntity = { roles?: string[]; vcardArray?: [string, unknown[][]] };
type RdapDomain = { events?: RdapEvent[]; entities?: RdapEntity[] };

// rdap.org rejects requests without a descriptive User-Agent (Node's default gets a 403).
const HEADERS = { accept: "application/rdap+json", "user-agent": "Revscam/1.0 (scam checker; +https://github.com/Snikdrek/Hello_App)" };

let bootstrap: Promise<Map<string, string>> | null = null;
function ianaBootstrap() {
  bootstrap ??= fetch("https://data.iana.org/rdap/dns.json", { headers: HEADERS, signal: AbortSignal.timeout(4000) })
    .then((r) => r.json() as Promise<{ services: [string[], string[]][] }>)
    .then((j) => {
      const m = new Map<string, string>();
      for (const [tlds, urls] of j.services) for (const t of tlds) m.set(t, urls[0]);
      return m;
    })
    .catch((e) => {
      bootstrap = null;
      throw e;
    });
  return bootstrap;
}

async function getJson(url: string, timeoutMs: number): Promise<RdapDomain | null> {
  const res = await fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(timeoutMs), redirect: "follow" });
  return res.ok ? ((await res.json()) as RdapDomain) : null;
}

function toInfo(data: RdapDomain): DomainInfo {
  const reg = data.events?.find((e) => e.eventAction === "registration")?.eventDate ?? null;
  const ageDays = reg ? Math.max(0, Math.floor((Date.now() - new Date(reg).getTime()) / 86_400_000)) : null;
  let registrar: string | null = null;
  const ent = data.entities?.find((e) => e.roles?.includes("registrar"));
  const fn = ent?.vcardArray?.[1]?.find((f) => f[0] === "fn");
  if (fn && typeof fn[3] === "string") registrar = fn[3];
  return { registeredOn: reg, ageDays, registrar };
}

export async function lookupDomain(domain: string, timeoutMs = 4000): Promise<DomainInfo | null> {
  const d = encodeURIComponent(domain.toLowerCase());
  try {
    const data = await getJson(`https://rdap.org/domain/${d}`, timeoutMs);
    if (data) return toInfo(data);
  } catch {
    /* try the bootstrap route */
  }
  try {
    const tld = domain.split(".").pop()!.toLowerCase();
    const base = (await ianaBootstrap()).get(tld);
    if (!base) return null;
    const data = await getJson(`${base.replace(/\/?$/, "/")}domain/${d}`, timeoutMs);
    return data ? toInfo(data) : null;
  } catch {
    return null;
  }
}
