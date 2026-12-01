import { headers } from "next/headers";
import { requireUser } from "@/lib/auth";
import { buildSummary } from "@/lib/summary";
import { mailReady } from "@/lib/mail";
import { sendSummaryAction } from "../actions";
import Shell from "@/components/admin/Shell";

export default async function Resumo({ searchParams }: { searchParams: Promise<{ ok?: string; err?: string }> }) {
  const user = await requireUser();
  const sp = await searchParams;
  const h = await headers();
  const s = await buildSummary(`${h.get("x-forwarded-proto") || "https"}://${h.get("host")}`);
  return (
    <Shell user={user} active="/admin/resumo/">
      <div className="head">
        <h1>Resumo diário</h1>
        {mailReady() && <form action={sendSummaryAction}><button className="b">Enviar agora por e-mail</button></form>}
      </div>
      <p className="mut">{mailReady() ? `Enviado todo dia às 7h30 para: ${process.env.MAIL_TO}.` : "O envio por e-mail ainda não está ligado (faltam as variáveis SMTP_USER, SMTP_PASS e MAIL_TO no Railway). Abaixo, a prévia do que vai chegar."}</p>
      {sp.ok && <p className="ok">Resumo enviado.</p>}
      {sp.err && <p className="err">Não consegui enviar: {sp.err}</p>}
      <p className="mut">Assunto: {s.subject}</p>
      <div className="card" dangerouslySetInnerHTML={{ __html: s.html }} />
    </Shell>
  );
}
