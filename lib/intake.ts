import { classifySource } from "./db";

const hits = new Map<string, number[]>();
/** Limite simples por IP para evitar spam no formulário. */
export function rateLimited(ip: string, max = 30, windowMs = 10 * 60_000) {
  const now = Date.now();
  const arr = (hits.get(ip) || []).filter((t) => now - t < windowMs);
  arr.push(now);
  hits.set(ip, arr);
  if (hits.size > 5000) hits.clear();
  return arr.length > max;
}

export const str = (v: unknown, max = 300) => (typeof v === "string" ? v.trim().slice(0, max) : "");
export const pousadaOf = (v: unknown) => (v === "cordel" || v === "praia" ? v : "");
export const dateOf = (v: unknown) => (typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null);

export function attribution(b: Record<string, unknown>) {
  const utm_source = str(b.utm_source, 120), utm_medium = str(b.utm_medium, 120), utm_campaign = str(b.utm_campaign, 160);
  const referrer = str(b.referrer, 400);
  return { utm_source, utm_medium, utm_campaign, referrer, source: classifySource(utm_source, referrer) };
}

export function ipOf(req: Request) {
  return (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "local";
}
