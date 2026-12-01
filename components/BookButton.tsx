"use client";
import { useEffect, useRef, useState } from "react";
import type { Lang, PousadaId } from "@/lib/site";
import { POUSADAS, bookingUrl, whatsappUrl } from "@/lib/site";
import { T } from "@/lib/i18n";

type Attr = { utm_source?: string; utm_medium?: string; utm_campaign?: string; referrer?: string };

/** Guarda a origem da primeira visita da sessão (UTM e site de onde veio). */
function attribution(): Attr {
  try {
    const saved = sessionStorage.getItem("attr");
    if (saved) return JSON.parse(saved);
    const u = new URLSearchParams(location.search);
    const ref = document.referrer && !document.referrer.startsWith(location.origin) ? document.referrer : "";
    const a: Attr = { utm_source: u.get("utm_source") || "", utm_medium: u.get("utm_medium") || "", utm_campaign: u.get("utm_campaign") || "", referrer: ref };
    sessionStorage.setItem("attr", JSON.stringify(a));
    return a;
  } catch {
    return {};
  }
}

function send(url: string, body: object) {
  try {
    fetch(url, { method: "POST", body: JSON.stringify(body), keepalive: true, headers: { "content-type": "application/json" } }).catch(() => {});
  } catch {}
}

const fmt = (d: string, lang: Lang) => (d ? new Date(d + "T12:00:00").toLocaleDateString(lang === "en" ? "en-GB" : lang === "es" ? "es-ES" : "pt-BR") : "");

export default function BookButton({ lang, pousada, className, children }: { lang: Lang; pousada?: PousadaId; className?: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [chosen, setChosen] = useState<PousadaId | undefined>(pousada);
  const [step, setStep] = useState<"choose" | "form">("choose");
  const t = T[lang];

  useEffect(() => { attribution(); }, []);

  const base = () => ({ pousada: chosen, lang, page: location.pathname, ...attribution() });
  const track = (type: string, channel = "") => {
    send("/api/track/", { type, channel, ...base() });
    try { (window as unknown as { dataLayer?: unknown[] }).dataLayer?.push({ event: "booking_click", kind: channel, pousada: chosen }); } catch {}
  };

  const open = () => { setChosen(pousada); setStep("choose"); ref.current?.showModal(); send("/api/track/", { type: "booking_open", ...base(), pousada }); };

  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!chosen) return;
    const f = new FormData(e.currentTarget);
    const v = (k: string) => String(f.get(k) || "").trim();
    send("/api/lead/", { ...base(), name: v("name"), phone: v("phone"), checkin: v("checkin"), checkout: v("checkout"), guests: v("guests"), website: v("website") });
    track("booking_whatsapp", "whatsapp");
    window.open(whatsappUrl(t.waFull(POUSADAS[chosen].name, v("name"), fmt(v("checkin"), lang), fmt(v("checkout"), lang), v("guests"))), "_blank", "noopener");
    ref.current?.close();
  };

  const today = new Date().toISOString().slice(0, 10);

  return (
    <>
      <button type="button" className={className} onClick={open}>{children}</button>
      <dialog ref={ref} className="book-dialog" aria-labelledby="book-title" onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }}>
        <div className="book-in">
          <h2 id="book-title">{t.modalTitle}</h2>
          {!pousada && (
            <fieldset className="which">
              <legend>{t.modalWhich}</legend>
              {(["cordel", "praia"] as PousadaId[]).map((id) => (
                <label key={id}>
                  <input type="radio" name="pousada" checked={chosen === id} onChange={() => setChosen(id)} />
                  {POUSADAS[id].name}
                </label>
              ))}
            </fieldset>
          )}

          {step === "choose" ? (
            <div className="book-options" aria-disabled={!chosen}>
              <button type="button" className="book-opt book-direct" onClick={() => chosen && setStep("form")}>
                <strong>{t.modalDirect}</strong>
                <span>{t.modalDirectText}</span>
              </button>
              <a className="book-opt" href={chosen ? bookingUrl(chosen, lang) : undefined} target="_blank" rel="noopener"
                onClick={(e) => { if (!chosen) e.preventDefault(); else track("booking_online", "online"); }}>
                <strong>{t.modalOnline}</strong>
                <span>{t.modalOnlineText}</span>
              </a>
            </div>
          ) : (
            <form className="book-form" onSubmit={submit}>
              <p className="muted">{t.fNote}</p>
              <label className="f-full">{t.fName}<input name="name" autoComplete="name" maxLength={120} /></label>
              <label>{t.fIn}<input type="date" name="checkin" min={today} /></label>
              <label>{t.fOut}<input type="date" name="checkout" min={today} /></label>
              <label>{t.fGuests}<input type="number" name="guests" min={1} max={20} inputMode="numeric" /></label>
              <label>{t.fPhone}<input name="phone" type="tel" autoComplete="tel" maxLength={40} /></label>
              <input name="website" tabIndex={-1} autoComplete="off" className="hp" aria-hidden="true" />
              <button className="btn f-full" type="submit">{t.fGo}</button>
              <a className="book-skip f-full" href={chosen ? whatsappUrl(t.waMsg(POUSADAS[chosen].name)) : undefined} target="_blank" rel="noopener"
                onClick={() => track("booking_whatsapp", "whatsapp")}>{t.fSkip}</a>
            </form>
          )}
          <button type="button" className="book-close" onClick={() => ref.current?.close()}>{t.close}</button>
        </div>
      </dialog>
    </>
  );
}
