/**
 * Domain registration lookup over RDAP (the official successor to WHOIS).
 * rdap.org redirects to the right registry. Returns null when the registry
 * can't be reached or doesn't publish the date, so the UI says "couldn't verify"
 * instead of guessing.
 */
export type DomainInfo = { registeredOn: string | null; ageDays: number | null; registrar: string | null };

type RdapEvent = { eventAction?: string; eventDate?: string };
type RdapEntity = { roles?: string[]; vcardArray?: [string, unknown[][]] };

export async function lookupDomain(domain: string, timeoutMs = 3500): Promise<DomainInfo | null> {
  try {
    const res = await fetch(`https://rdap.org/domain/${encodeURIComponent(domain)}`, {
      headers: { accept: "application/rdap+json" },
      signal: AbortSignal.timeout(timeoutMs),
      redirect: "follow",
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { events?: RdapEvent[]; entities?: RdapEntity[] };
    const reg = data.events?.find((e) => e.eventAction === "registration")?.eventDate ?? null;
    const ageDays = reg ? Math.max(0, Math.floor((Date.now() - new Date(reg).getTime()) / 86_400_000)) : null;
    let registrar: string | null = null;
    const ent = data.entities?.find((e) => e.roles?.includes("registrar"));
    const fn = ent?.vcardArray?.[1]?.find((f) => f[0] === "fn");
    if (fn && typeof fn[3] === "string") registrar = fn[3];
    return { registeredOn: reg, ageDays, registrar };
  } catch {
    return null;
  }
}
