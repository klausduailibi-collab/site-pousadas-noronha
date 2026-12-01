import { Alegreya, Alegreya_Sans } from "next/font/google";
import "./admin.css";

const display = Alegreya({ subsets: ["latin"], weight: ["500"], variable: "--f-display", display: "swap" });
const body = Alegreya_Sans({ subsets: ["latin"], weight: ["400", "500", "700"], variable: "--f-body", display: "swap" });

export const metadata = { title: "Central · Estrela Cordel & Estrela Praia", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default function AdminRoot({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${display.variable} ${body.variable}`}>
      <body className="adm">{children}</body>
    </html>
  );
}
