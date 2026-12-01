import { hasDb, q } from "@/lib/db";
import { attribution, dateOf, ipOf, pousadaOf, rateLimited, str } from "@/lib/intake";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  if (!hasDb()) return Response.json({ ok: false }, { status: 503 });
  if (rateLimited("l:" + ipOf(req), 15)) return Response.json({ ok: false }, { status: 429 });
  let b: Record<string, unknown> = {};
  try { b = JSON.parse(await req.text()); } catch { return Response.json({ ok: false }, { status: 400 }); }
  if (str(b.website)) return Response.json({ ok: true }); // armadilha para robôs
  const pousada = pousadaOf(b.pousada);
  if (!pousada) return Response.json({ ok: false }, { status: 400 });
  const guests = Number.isFinite(Number(b.guests)) && Number(b.guests) > 0 ? Math.min(Number(b.guests), 20) : null;
  const a = attribution(b);
  const rows = await q<{ id: number }>(
    `insert into leads(pousada,name,phone,email,checkin,checkout,guests,message,channel,source,utm_source,utm_medium,utm_campaign,referrer,page,lang)
     values($1,$2,$3,$4,$5,$6,$7,$8,'whatsapp',$9,$10,$11,$12,$13,$14,$15) returning id`,
    [pousada, str(b.name, 120), str(b.phone, 40), str(b.email, 160), dateOf(b.checkin), dateOf(b.checkout), guests, str(b.message, 1000),
     a.source, a.utm_source, a.utm_medium, a.utm_campaign, a.referrer, str(b.page, 300), str(b.lang, 5) || "pt"],
  );
  return Response.json({ ok: true, id: rows[0].id });
}
