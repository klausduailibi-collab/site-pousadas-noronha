import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { q } from "@/lib/db";
import { dtt, type Lead } from "@/lib/admin-data";
import { deleteLeadAction } from "../../actions";
import Shell from "@/components/admin/Shell";
import LeadForm from "@/components/admin/LeadForm";

export default async function Pedido({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const sp = await searchParams;
  const rows = await q<Lead>("select * from leads where id=$1", [Number(id) || 0]);
  const l = rows[0];
  if (!l) notFound();
  const wa = l.phone.replace(/\D/g, "");
  return (
    <Shell user={user} active="/admin/pedidos/">
      <p><Link href="/admin/pedidos/" className="lnk">← Pedidos</Link></p>
      <div className="head">
        <h1>{l.name || "Pedido sem nome"}</h1>
        {wa.length >= 10 && <a className="b ghost" href={`https://wa.me/${wa.length <= 11 ? "55" + wa : wa}`} target="_blank" rel="noopener">Abrir conversa no WhatsApp</a>}
      </div>
      {sp.ok && <p className="ok" role="status">Alterações salvas.</p>}
      <p className="mut">Recebido em {dtt(l.created_at)} · canal {l.channel}{l.page ? ` · página ${l.page}` : ""}{l.utm_campaign ? ` · campanha ${l.utm_campaign}` : ""}{l.referrer ? ` · veio de ${l.referrer}` : ""}</p>
      <LeadForm lead={l} />
      {l.message && (
        <section className="card">
          <h2>{l.channel === "ia" ? "Conversa com a IA do site" : "Mensagem"}</h2>
          <pre className="transcript">{l.message}</pre>
        </section>
      )}
      <form action={deleteLeadAction} className="danger">
        <input type="hidden" name="id" value={l.id} />
        <button className="lnk">Excluir este pedido</button>
      </form>
    </Shell>
  );
}
