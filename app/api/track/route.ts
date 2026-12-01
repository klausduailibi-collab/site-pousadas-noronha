import { hasDb, q } from "@/lib/db";
import { attribution, ipOf, pousadaOf, rateLimited, str } from "@/lib/intake";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  if (!hasDb()) return new Response(null, { status: 204 });
  if (rateLimited("t:" + ipOf(req), 120)) return new Response(null, { status: 429 });
  let b: Record<string, unknown> = {};
  try { b = JSON.parse(await req.text()); } catch { return new Response(null, { status: 400 }); }
  const type = str(b.type, 40);
  if (!["booking_open", "booking_whatsapp", "booking_online"].includes(type)) return new Response(null, { status: 400 });
  const a = attribution(b);
  await q(
    `insert into events(type,pousada,channel,page,lang,source,utm_source,utm_medium,utm_campaign,referrer)
     values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
    [type, pousadaOf(b.pousada), str(b.channel, 20), str(b.page, 300), str(b.lang, 5), a.source, a.utm_source, a.utm_medium, a.utm_campaign, a.referrer],
  );
  return new Response(null, { status: 204 });
}
