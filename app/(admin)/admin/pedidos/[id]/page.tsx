import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { q } from "@/lib/db";
import { dt, dtt, POUSADA_NAME, type Lead } from "@/lib/admin-data";
import { deleteLeadAction } from "../../actions";
import Shell from "@/components/admin/Shell";
import LeadForm from "@/components/admin/LeadForm";

function templates(l: Lead) {
  const nome = (l.name || "").split(" ")[0] || "";
  const p = POUSADA_NAME[l.pousada] ? `Pousada ${POUSADA_NAME[l.pousada]}` : "pousada";
  const datas = l.checkin ? `de ${dt(l.checkin)} a ${dt(l.checkout)}` : "nas suas datas";
  return [
    { label: "Primeiro contato", text: `Olá${nome ? ", " + nome : ""}! Aqui é da ${p}, em Fernando de Noronha. Recebemos seu pedido para ${datas}${l.guests ? `, ${l.guests} hóspedes` : ""}. Já estou verificando a disponibilidade e te mando os valores em seguida.` },
    { label: "Seguir o orçamento", text: `Olá${nome ? ", " + nome : ""}! Passando para saber se ficou alguma dúvida sobre o orçamento da ${p} ${datas}. Se quiser, seguro o quarto para você enquanto decide.` },
    { label: "Antes da chegada", text: `Olá${nome ? ", " + nome : ""}! Falta pouco para a sua chegada na ${p}. Pode nos avisar o horário previsto do voo? Lembre de pagar a TPA (Taxa de Preservação Ambiental) antes da viagem e de levar documento com foto. Qualquer dúvida, é só chamar.` },
    { label: "Pedir avaliação", text: `Olá${nome ? ", " + nome : ""}! Foi um prazer receber você na ${p}. Se puder, deixe uma avaliação sobre a sua estadia: isso ajuda muito a gente. Obrigado e volte sempre!` },
  ];
}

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
      {wa.length >= 10 && (
        <section className="card">
          <h2>Mensagens prontas</h2>
          <p className="mut">Abre o WhatsApp com o texto preenchido. Você revisa e envia.</p>
          <div className="row-btns">
            {templates(l).map((t) => <a key={t.label} className="b ghost" target="_blank" rel="noopener" href={`https://wa.me/${wa.length <= 11 ? "55" + wa : wa}?text=${encodeURIComponent(t.text)}`}>{t.label}</a>)}
          </div>
        </section>
      )}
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
