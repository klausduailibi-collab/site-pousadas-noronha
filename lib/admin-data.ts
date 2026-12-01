import "server-only";
import { q } from "./db";

export type Lead = {
  id: number; created_at: Date; updated_at: Date; pousada: string; name: string; phone: string; email: string;
  checkin: Date | null; checkout: Date | null; guests: number | null; message: string; status: string; value: string | null;
  channel: string; source: string; utm_source: string; utm_medium: string; utm_campaign: string; referrer: string; page: string; lang: string; notes: string;
};

export const POUSADA_NAME: Record<string, string> = { cordel: "Estrela Cordel", praia: "Estrela Praia", "": "—" };

export const brl = (v: string | number | null) => (v == null || v === "" ? "—" : Number(v).toLocaleString("pt-BR", { style: "currency", currency: "BRL" }));
export const dt = (v: Date | string | null) => (v ? new Date(v).toLocaleDateString("pt-BR", { timeZone: "UTC" }) : "—");
export const dtt = (v: Date | string | null) => (v ? new Date(v).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) : "—");
export const iso = (v: Date | string | null) => (v ? new Date(v).toISOString().slice(0, 10) : "");

export async function dashboard(days: number) {
  const since = `now() - interval '${days} days'`;
  const [clicks, bySource, daily, leadStatus, arrivals, totals] = await Promise.all([
    q<{ pousada: string; channel: string; n: number }>(
      `select pousada, channel, count(*)::int n from events where created_at > ${since} and type in ('booking_whatsapp','booking_online') group by 1,2`),
    q<{ source: string; clicks: number; leads: number; reservas: number }>(
      `with c as (select source, count(*)::int n from events where created_at > ${since} and type in ('booking_whatsapp','booking_online') group by 1),
            l as (select source, count(*)::int n, count(*) filter (where status='reservado')::int r from leads where created_at > ${since} group by 1)
       select coalesce(c.source,l.source) source, coalesce(c.n,0) clicks, coalesce(l.n,0) leads, coalesce(l.r,0) reservas
       from c full join l on c.source=l.source order by 2 desc, 3 desc`),
    q<{ dia: string; whatsapp: number; online: number }>(
      `select to_char(d,'YYYY-MM-DD') as dia,
              (select count(*)::int from events e where e.type='booking_whatsapp' and (e.created_at at time zone 'America/Sao_Paulo')::date=d) whatsapp,
              (select count(*)::int from events e where e.type='booking_online' and (e.created_at at time zone 'America/Sao_Paulo')::date=d) online
       from generate_series((now() at time zone 'America/Sao_Paulo')::date - ${days - 1}, (now() at time zone 'America/Sao_Paulo')::date, interval '1 day') d order by d`),
    q<{ status: string; n: number; total: string | null }>(
      `select status, count(*)::int n, sum(value)::text total from leads where created_at > ${since} group by 1`),
    q<Lead>(`select * from leads where status='reservado' and checkin >= (now() at time zone 'America/Sao_Paulo')::date order by checkin limit 8`),
    q<{ opens: number; visitors_pages: number }>(
      `select count(*) filter (where type='booking_open')::int opens, 0 visitors_pages from events where created_at > ${since}`),
  ]);
  return { clicks, bySource, daily, leadStatus, arrivals, opens: totals[0]?.opens ?? 0 };
}
