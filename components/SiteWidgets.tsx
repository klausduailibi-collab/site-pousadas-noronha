"use client";
import { useEffect, useRef, useState } from "react";
import type { Lang } from "@/lib/site";
import { whatsappUrl } from "@/lib/site";

const L = {
  pt: { wa: "Falar no WhatsApp", waMsg: "Olá! Vim pelo site e queria tirar uma dúvida.", ask: "Tire suas dúvidas", title: "Atendimento Estrela", hello: "Oi! Posso ajudar com as pousadas, as praias e a sua viagem para Noronha. Quer ver valores para algumas datas?", ph: "Escreva sua pergunta", send: "Enviar", close: "Fechar", err: "Não consegui responder agora. Fale com a gente pelo WhatsApp.", go: "Continuar no WhatsApp com a equipe", note: "Respostas automáticas. Disponibilidade e valores finais são confirmados pela equipe." },
  en: { wa: "Chat on WhatsApp", waMsg: "Hi! I found you on the website and have a question.", ask: "Ask us anything", title: "Estrela assistant", hello: "Hi! I can help with the guesthouses, the beaches and your trip to Noronha. Would you like rates for some dates?", ph: "Type your question", send: "Send", close: "Close", err: "I couldn't answer right now. Please message us on WhatsApp.", go: "Continue on WhatsApp with our team", note: "Automated answers. Availability and final rates are confirmed by our team." },
  es: { wa: "Hablar por WhatsApp", waMsg: "¡Hola! Llegué por el sitio y tengo una pregunta.", ask: "Resuelve tus dudas", title: "Atención Estrela", hello: "¡Hola! Puedo ayudarte con las posadas, las playas y tu viaje a Noronha. ¿Quieres ver tarifas para algunas fechas?", ph: "Escribe tu pregunta", send: "Enviar", close: "Cerrar", err: "No pude responder ahora. Escríbenos por WhatsApp.", go: "Continuar por WhatsApp con el equipo", note: "Respuestas automáticas. La disponibilidad y las tarifas finales las confirma el equipo." },
};

type Msg = { role: "user" | "assistant"; text: string };
type Pedido = { pousada?: string; nome?: string; chegada?: string; saida?: string; hospedes?: number | string };

function attr() {
  try { return JSON.parse(sessionStorage.getItem("attr") || "{}"); } catch { return {}; }
}

export default function SiteWidgets({ lang }: { lang: Lang }) {
  const t = L[lang];
  const [ai, setAi] = useState(false);
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [busy, setBusy] = useState(false);
  const [handoff, setHandoff] = useState<Pedido | null>(null);
  const chatId = useRef<string | undefined>(undefined);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch("/api/chat/").then((r) => r.json()).then((d) => setAi(Boolean(d.enabled))).catch(() => {});
    try { const s = sessionStorage.getItem("chat"); if (s) { const d = JSON.parse(s); setMsgs(d.msgs || []); chatId.current = d.id; } } catch {}
  }, []);
  useEffect(() => {
    box.current?.scrollTo({ top: box.current.scrollHeight });
    try { sessionStorage.setItem("chat", JSON.stringify({ msgs, id: chatId.current })); } catch {}
  }, [msgs, busy]);

  const send = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const input = e.currentTarget.elements.namedItem("q") as HTMLInputElement;
    const text = input.value.trim();
    if (!text || busy) return;
    input.value = "";
    const next: Msg[] = [...msgs, { role: "user", text }];
    setMsgs(next);
    setBusy(true);
    try {
      const r = await fetch("/api/chat/", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ messages: next, chatId: chatId.current, lang, page: location.pathname, ...attr() }),
      });
      const d = await r.json();
      if (!d.ok) throw new Error();
      chatId.current = d.chatId;
      setMsgs([...next, { role: "assistant", text: d.text }]);
      if (d.handoff) setHandoff(d.pedido || {});
    } catch {
      setMsgs([...next, { role: "assistant", text: t.err }]);
    } finally {
      setBusy(false);
    }
  };

  const waText = handoff
    ? `${t.waMsg} ${[handoff.nome, handoff.chegada && handoff.saida ? `${handoff.chegada} → ${handoff.saida}` : "", handoff.hospedes ? `${handoff.hospedes} hósp.` : ""].filter(Boolean).join(" · ")}`
    : t.waMsg;

  return (
    <div className="float">
      {ai && open && (
        <section className="chat" aria-label={t.title}>
          <header>
            <strong>{t.title}</strong>
            <button type="button" onClick={() => setOpen(false)} aria-label={t.close}>×</button>
          </header>
          <div className="chat-log" ref={box} aria-live="polite">
            <p className="m m-a">{t.hello}</p>
            {msgs.map((m, i) => <p key={i} className={`m ${m.role === "user" ? "m-u" : "m-a"}`}>{m.text}</p>)}
            {busy && <p className="m m-a m-wait" aria-label="…"><span /><span /><span /></p>}
            {handoff && <a className="chat-go" href={whatsappUrl(waText)} target="_blank" rel="noopener">{t.go}</a>}
          </div>
          <form onSubmit={send} className="chat-in">
            <input name="q" placeholder={t.ph} aria-label={t.ph} maxLength={1000} autoComplete="off" />
            <button type="submit" disabled={busy}>{t.send}</button>
          </form>
          <p className="chat-note">{t.note}</p>
        </section>
      )}
      <div className="float-btns">
        {ai && !open && <button type="button" className="fb fb-ask" onClick={() => setOpen(true)}>{t.ask}</button>}
        <a className="fb fb-wa" href={whatsappUrl(t.waMsg)} target="_blank" rel="noopener" aria-label={t.wa}
          onClick={() => { try { navigator.sendBeacon?.("/api/track/", JSON.stringify({ type: "booking_whatsapp", channel: "whatsapp-flutuante", lang, page: location.pathname, ...attr() })); } catch {} }}>
          <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2c-1.5 0-3-.4-4.3-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.8-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3Z"/></svg>
        </a>
      </div>
    </div>
  );
}
