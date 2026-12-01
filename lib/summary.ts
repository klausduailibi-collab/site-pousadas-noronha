import { q, ROOM_COUNT } from "./db";

const NAME: Record<string, string> = { cordel: "Estrela Cordel", praia: "Estrela Praia" };
const brl = (v: unknown) => (v == null ? "—" : Number(v).toLocaleString("pt-BR", { style: "currency", currency: "BRL" }));
const d = (v: unknown) => (v ? new Date(v as string).toLocaleDateString("pt-BR", { timeZone: "UTC" }) : "—");
const esc = (s: unknown) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

/** Resumo do dia em HTML (e-mail) — mesmo conteúdo da prévia na central. */
export async function buildSummary(baseUrl: string) {
  const today = "(now() at time zone 'America/Sao_Paulo')::date";
  const [clicks, novos, pendentes, chegadas, occ, chats] = await Promise.all([
    q<{ channel: string; n: number }>(`select channel, count(*)::int n from events where created_at > now() - interval '24 hours' and type in ('booking_whatsapp','booking_online') group by 1`),
    q<{ id: number; name: string; pousada: string; checkin: string; checkout: string; guests: number; source: string }>(`select id,name,pousada,checkin,checkout,guests,source from leads where created_at > now() - interval '24 hours' order by created_at`),
    q<{ id: number; name: string; pousada: string; created_at: string }>(`select id,name,pousada,created_at from leads where status='novo' and created_at < now() - interval '2 hours' order by created_at limit 20`),
    q<{ pousada: string; guest: string; room: string; people: number; checkin: string; total: string; balance: string }>(
      `select pousada,guest,room,people,checkin,total,balance from stays where checkin between ${today} and ${today} + 1 and lower(status) not similar to '%(cancel|no show|exclu)%' order by checkin, pousada`),
    q<{ pousada: string; n: number }>(
      `select p.pousada, count(s.id)::int n from generate_series(${today}, ${today} + 6, interval '1 day') g
       cross join (values ('cordel'),('praia')) p(pousada)
       left join stays s on s.pousada=p.pousada and s.checkin<=g and s.checkout>g and lower(s.status) not similar to '%(cancel|no show|exclu)%' group by 1`),
    q<{ n: number }>(`select count(*)::int n from chats where updated_at > now() - interval '24 hours'`),
  ]);
  const total = clicks.reduce((a, b) => a + b.n, 0);
  const pct = (p: string) => Math.round(((occ.find((o) => o.pousada === p)?.n ?? 0) / (7 * ROOM_COUNT[p])) * 100);
  const li = (s: string) => `<li style="margin:4px 0">${s}</li>`;
  const sec = (t: string, body: string) => `<h2 style="font:500 18px Georgia,serif;margin:24px 0 8px;color:#123f47">${t}</h2>${body}`;
  const html = `<div style="font:15px/1.5 Arial,sans-serif;color:#1b2425;max-width:640px">
  <h1 style="font:500 24px Georgia,serif;margin:0 0 4px">Resumo da central · Estrela Cordel &amp; Estrela Praia</h1>
  <p style="color:#646862;margin:0">${new Date().toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo", weekday: "long", day: "2-digit", month: "long" })}</p>
  ${sec("Últimas 24 horas", `<ul>${li(`<b>${total}</b> cliques em reservar (${clicks.map((c) => `${c.n} ${c.channel}`).join(", ") || "nenhum"})`)}${li(`<b>${novos.length}</b> pedidos novos no CRM`)}${li(`<b>${chats[0]?.n ?? 0}</b> conversas com a IA do site`)}</ul>`)}
  ${novos.length ? sec("Pedidos novos", `<ul>${novos.map((l) => li(`<a href="${baseUrl}/admin/pedidos/${l.id}/">${esc(l.name || "Sem nome")}</a> · ${NAME[l.pousada] ?? ""} · ${d(l.checkin)} a ${d(l.checkout)} · ${l.guests ?? "?"} hósp. · ${esc(l.source)}`)).join("")}</ul>`) : ""}
  ${pendentes.length ? sec("⚠ Sem resposta há mais de 2 horas", `<ul>${pendentes.map((l) => li(`<a href="${baseUrl}/admin/pedidos/${l.id}/">${esc(l.name || "Sem nome")}</a> · ${NAME[l.pousada] ?? ""}`)).join("")}</ul>`) : ""}
  ${sec("Chegadas hoje e amanhã", chegadas.length ? `<ul>${chegadas.map((s) => li(`${d(s.checkin)} · <b>${esc(s.guest)}</b> · ${NAME[s.pousada]} · ${esc(s.room)} · ${s.people ?? "?"} hósp.${Number(s.balance) > 0 ? ` · <b>saldo ${brl(s.balance)}</b>` : ""}`)).join("")}</ul>` : `<p>Nenhuma chegada registrada (dados da última importação do HotelFlow).</p>`)}
  ${sec("Ocupação dos próximos 7 dias", `<p>Estrela Cordel: <b>${pct("cordel")}%</b> · Estrela Praia: <b>${pct("praia")}%</b></p>`)}
  <p style="margin-top:28px"><a href="${baseUrl}/admin/" style="background:#123f47;color:#fff;padding:10px 16px;text-decoration:none;border-radius:3px">Abrir a central</a></p>
  </div>`;
  return { html, subject: `Central Estrela · ${novos.length} pedido(s) novo(s) · ${pendentes.length ? pendentes.length + " sem resposta" : "tudo respondido"}` };
}
