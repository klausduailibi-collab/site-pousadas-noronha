export type Lang = "pt" | "en" | "es";

export const SITE_URL = (process.env.SITE_URL || "https://pousadaestrelacordel.com.br").replace(/\/$/, "");

export const WHATSAPP = "5581983538832";

const omnibeesLang: Record<Lang, string> = { pt: "pt-BR", en: "en-US", es: "es-ES" };

export const POUSADAS = {
  cordel: {
    id: "cordel",
    name: "Pousada Estrela Cordel",
    short: "Estrela Cordel",
    omnibees: "https://book.omnibees.com/chain/9631/hotel/18101",
    address: "R. Dom Juquinha I, Vila dos Trinta, Fernando de Noronha - PE, 53990-000",
    mapsUrl: "https://www.google.com/maps/search/?api=1&query=Pousada+Estrela+Cordel+Fernando+de+Noronha",
    instagram: "https://www.instagram.com/pousadaestrelacordel/",
  },
  praia: {
    id: "praia",
    name: "Pousada Estrela Praia",
    short: "Estrela Praia",
    omnibees: "https://book.omnibees.com/chain/9631/hotel/21517",
    address: "Estrada da Alamoa, 147, Fernando de Noronha - PE, 53990-000",
    mapsUrl: "https://www.google.com/maps/search/?api=1&query=Estrada+da+Alamoa+147+Fernando+de+Noronha",
    instagram: "https://www.instagram.com/pousadacostanoronhamar/",
  },
} as const;

export type PousadaId = keyof typeof POUSADAS;

export function bookingUrl(id: PousadaId, lang: Lang) {
  return `${POUSADAS[id].omnibees}?lang=${omnibeesLang[lang]}`;
}

export function whatsappUrl(text: string) {
  return `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}`;
}

export function langPrefix(lang: Lang) {
  return lang === "pt" ? "" : `/${lang}`;
}
