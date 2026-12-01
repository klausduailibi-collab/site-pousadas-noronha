import Link from "next/link";
import type { Lang } from "@/lib/site";
import { POUSADAS, langPrefix } from "@/lib/site";
import { T } from "@/lib/i18n";
import BookButton from "./BookButton";

export function Pic({ name, alt, sizes = "100vw", priority = false, className }: { name: string; alt: string; sizes?: string; priority?: boolean; className?: string }) {
  return (
    <img
      className={className}
      src={`/img/${name}-1600.webp`}
      srcSet={`/img/${name}-800.webp 800w, /img/${name}-1600.webp 1600w`}
      sizes={sizes}
      alt={alt}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : "auto"}
      decoding="async"
    />
  );
}

/** Faixa inspirada nas xilogravuras do cordel: estrelas e serrilhado. */
export function CordelBand() {
  return (
    <div className="band" aria-hidden="true">
      <svg width="100%" height="28">
        <defs>
          <pattern id="cordel" width="56" height="28" patternUnits="userSpaceOnUse">
            <path d="M0 28 L7 20 L14 28 L21 20 L28 28 L35 20 L42 28 L49 20 L56 28 Z" fill="currentColor" />
            <path d="M28 2 l2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9-4.3-4.1 5.9-.8z" fill="currentColor" />
          </pattern>
        </defs>
        <rect width="100%" height="28" fill="url(#cordel)" />
      </svg>
    </div>
  );
}

const switchPaths = (path: string) => {
  const clean = path.replace(/^\/(en|es)(?=\/)/, "");
  return { pt: clean || "/", en: `/en${clean}`, es: `/es${clean}` };
};

export function Header({ lang, path, translated = true }: { lang: Lang; path: string; translated?: boolean }) {
  const t = T[lang];
  const p = langPrefix(lang);
  const sw = switchPaths(path);
  return (
    <header className="top">
      <div className="wrap top-in">
        <Link href={`${p}/`} className="brand">
          <span className="brand-star" aria-hidden="true">★</span>
          <span>Estrela Cordel <em>&amp;</em> Estrela Praia</span>
        </Link>
        <nav aria-label="Menu" className="nav">
          <Link href={t.paths.rooms}>{t.nav.rooms}</Link>
          <Link href={t.paths.praia}>{t.nav.praia}</Link>
          <Link href={t.paths.gallery}>{t.nav.gallery}</Link>
          <Link href={t.paths.blog}>{t.nav.blog}</Link>
        </nav>
        <div className="top-right">
          {translated && (
            <div className="langs" aria-label="Idioma">
              {(["pt", "en", "es"] as Lang[]).map((l) => (
                <a key={l} href={sw[l]} aria-current={l === lang ? "true" : undefined} hrefLang={l}>
                  {l.toUpperCase()}
                </a>
              ))}
            </div>
          )}
          <BookButton lang={lang} className="btn btn-small">{t.nav.book}</BookButton>
        </div>
      </div>
    </header>
  );
}

export function Footer({ lang }: { lang: Lang }) {
  const t = T[lang];
  return (
    <footer className="foot">
      <CordelBand />
      <div className="wrap foot-in">
        <div>
          <p className="foot-tag">{t.footerTag}</p>
          <p className="muted">© {new Date().getFullYear()} Estrela Cordel &amp; Estrela Praia. {t.rights}</p>
        </div>
        {(["cordel", "praia"] as const).map((id) => (
          <div key={id}>
            <p className="foot-name">{POUSADAS[id].name}</p>
            <p className="muted">{POUSADAS[id].address}</p>
            <p className="foot-links">
              <a href={POUSADAS[id].mapsUrl} target="_blank" rel="noopener">{t.directions}</a>
              <a href={POUSADAS[id].instagram} target="_blank" rel="noopener">Instagram</a>
            </p>
          </div>
        ))}
      </div>
    </footer>
  );
}

export function RoomCard({ lang, room }: { lang: Lang; room: (typeof import("@/lib/i18n").ROOMS)[number] }) {
  const t = T[lang];
  return (
    <article className="room">
      <Pic name={room.img} alt={room.name[lang]} sizes="(max-width: 800px) 100vw, 33vw" />
      <div className="room-body">
        <h3>{room.name[lang]}</h3>
        <p>{room.text[lang]}</p>
        <ul className="facts">
          <li>{room.guests[lang]}</li>
          {room.beds[lang].map((b) => <li key={b}>{b}</li>)}
          {room.extras[lang].map((b) => <li key={b}>{b}</li>)}
        </ul>
        <div className="room-foot">
          {room.priceFrom ? <p className="price"><span>{t.from}</span> <strong>R$ {room.priceFrom}</strong> <span>{t.perNight}</span></p> : <span />}
          <BookButton lang={lang} pousada={room.pousada} className="btn btn-small">{t.book}</BookButton>
        </div>
      </div>
    </article>
  );
}
