"use client";
import { useRef, useState } from "react";
import type { Lang, PousadaId } from "@/lib/site";
import { POUSADAS, bookingUrl, whatsappUrl } from "@/lib/site";
import { T } from "@/lib/i18n";

export default function BookButton({
  lang,
  pousada,
  className,
  children,
}: {
  lang: Lang;
  pousada?: PousadaId;
  className?: string;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [chosen, setChosen] = useState<PousadaId | undefined>(pousada);
  const t = T[lang];

  const track = (kind: string) => {
    try {
      const w = window as unknown as { dataLayer?: unknown[] };
      w.dataLayer?.push({ event: "booking_click", kind, pousada: chosen });
    } catch {}
  };

  return (
    <>
      <button type="button" className={className} onClick={() => { setChosen(pousada); ref.current?.showModal(); }}>
        {children}
      </button>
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
          <div className="book-options" aria-disabled={!chosen}>
            <a
              className="book-opt book-direct"
              href={chosen ? whatsappUrl(t.waMsg(POUSADAS[chosen].name)) : undefined}
              target="_blank"
              rel="noopener"
              onClick={(e) => { if (!chosen) e.preventDefault(); else track("whatsapp"); }}
            >
              <strong>{t.modalDirect}</strong>
              <span>{t.modalDirectText}</span>
            </a>
            <a
              className="book-opt"
              href={chosen ? bookingUrl(chosen, lang) : undefined}
              target="_blank"
              rel="noopener"
              onClick={(e) => { if (!chosen) e.preventDefault(); else track("online"); }}
            >
              <strong>{t.modalOnline}</strong>
              <span>{t.modalOnlineText}</span>
            </a>
          </div>
          <button type="button" className="book-close" onClick={() => ref.current?.close()}>{t.close}</button>
        </div>
      </dialog>
    </>
  );
}
