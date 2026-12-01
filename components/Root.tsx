import { Alegreya, Alegreya_Sans } from "next/font/google";
import type { Lang } from "@/lib/site";
import { T } from "@/lib/i18n";
import "@/app/globals.css";

const display = Alegreya({ subsets: ["latin"], weight: ["400", "500", "700"], style: ["normal", "italic"], variable: "--f-display", display: "swap" });
const body = Alegreya_Sans({ subsets: ["latin"], weight: ["400", "500", "700"], variable: "--f-body", display: "swap" });

export default function Root({ lang, children }: { lang: Lang; children: React.ReactNode }) {
  return (
    <html lang={T[lang].htmlLang} className={`${display.variable} ${body.variable}`}>
      <body>{children}</body>
    </html>
  );
}
