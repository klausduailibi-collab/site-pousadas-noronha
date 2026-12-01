import { randomUUID } from "node:crypto";
import { hasDb, q } from "@/lib/db";
import { attribution, dateOf, ipOf, rateLimited, str } from "@/lib/intake";
import { askGemini, extractPedido, type ChatMsg } from "@/lib/assistant";

export const dynamic = "force-dynamic";

const enabled = () => Boolean(process.env.GEMINI_API_KEY);

export async function GET() {
  return Response.json({ enabled: enabled() });
}

export async function POST(req: Request) {
  if (!enabled()) return Response.json({ ok: false, error: "off" }, { status: 503 });
  if (rateLimited("c:" + ipOf(req), 40)) return Response.json({ ok: false, error: "rate" }, { status: 429 });
  let b: Record<string, unknown> = {};
  try { b = JSON.parse(await req.text()); } catch { return Response.json({ ok: false }, { status: 400 }); }
  const raw = Array.isArray(b.messages) ? b.messages : [];
  const messages: ChatMsg[] = raw.slice(-16).map((m: { role?: string; text?: string }): ChatMsg => ({
    role: m?.role === "assistant" ? "assistant" : "user",
    text: str(m?.text, 1000),
  })).filter((m) => m.text);
  if (!messages.length || messages[messages.length - 1].role !== "user") return Response.json({ ok: false }, { status: 400 });

  const today = new Date().toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo", weekday: "long", day: "2-digit", month: "long", year: "numeric" });
  let answer: string;
  try {
    answer = await askGemini(messages, today);
  } catch (e) {
    console.error("[chat]", e);
    return Response.json({ ok: false, error: "ai" }, { status: 502 });
  }
  const { clean, pedido } = extractPedido(answer);
  const chatId = /^[0-9a-f-]{36}$/.test(String(b.chatId)) ? String(b.chatId) : randomUUID();
  const lang = str(b.lang, 5) || "pt";
  const a = attribution(b);
  const transcript: ChatMsg[] = [...messages, { role: "assistant", text: clean }];
  let leadId: number | null = null;

  if (hasDb()) {
    try {
      const prev = await q<{ lead_id: number | null }>("select lead_id from chats where id=$1", [chatId]);
      leadId = prev[0]?.lead_id ?? null;
      if (pedido) {
        const pousada = pedido.pousada === "praia" ? "praia" : "cordel";
        const guests = Number(pedido.hospedes) > 0 ? Math.min(Number(pedido.hospedes), 20) : null;
        const msg = transcript.map((m) => `${m.role === "user" ? "Hóspede" : "IA"}: ${m.text}`).join("\n").slice(0, 8000);
        const vals = [pousada, str(pedido.nome, 120), str(pedido.telefone, 40), dateOf(pedido.chegada), dateOf(pedido.saida), guests, msg];
        if (leadId) {
          await q("update leads set pousada=$1,name=coalesce(nullif($2,''),name),phone=coalesce(nullif($3,''),phone),checkin=coalesce($4,checkin),checkout=coalesce($5,checkout),guests=coalesce($6,guests),message=$7,updated_at=now() where id=$8", [...vals, leadId]);
        } else {
          const r = await q<{ id: number }>(
            `insert into leads(pousada,name,phone,checkin,checkout,guests,message,channel,source,utm_source,utm_medium,utm_campaign,referrer,page,lang,notes)
             values($1,$2,$3,$4,$5,$6,$7,'ia',$8,$9,$10,$11,$12,$13,$14,$15) returning id`,
            [...vals, a.source, a.utm_source, a.utm_medium, a.utm_campaign, a.referrer, str(b.page, 300), lang,
             pedido.pousada === "indefinida" ? "Pousada ainda não escolhida (veio pela IA do site)." : "Veio pela IA do site."],
          );
          leadId = r[0].id;
        }
      }
      await q(
        `insert into chats(id,lang,page,source,messages,lead_id) values($1,$2,$3,$4,$5::jsonb,$6)
         on conflict (id) do update set messages=excluded.messages, lead_id=coalesce(excluded.lead_id, chats.lead_id), updated_at=now()`,
        [chatId, lang, str(b.page, 300), a.source, JSON.stringify(transcript), leadId],
      );
    } catch (e) {
      console.error("[chat:db]", e);
    }
  }
  return Response.json({ ok: true, chatId, text: clean, handoff: Boolean(pedido), pedido });
}
