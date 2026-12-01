import type { Metadata } from "next";
import { SITE_URL, type Lang } from "./site";
import { T } from "./i18n";

export function pageMeta(lang: Lang, path: string, title: string, description: string, translated = true): Metadata {
  const url = `${SITE_URL}${lang === "pt" ? "" : "/" + lang}${path}`;
  return {
    title, description,
    metadataBase: new URL(SITE_URL),
    alternates: {
      canonical: url,
      languages: translated
        ? { "pt-BR": `${SITE_URL}${path}`, en: `${SITE_URL}/en${path}`, es: `${SITE_URL}/es${path}`, "x-default": `${SITE_URL}${path}` }
        : undefined,
    },
    openGraph: { title, description, url, siteName: "Estrela Cordel & Estrela Praia", locale: T[lang].htmlLang, type: "website",
      images: [{ url: `${SITE_URL}/img/hero-web-scaled-1600.webp` }] },
    icons: { icon: "/favicon.png" },
  };
}
