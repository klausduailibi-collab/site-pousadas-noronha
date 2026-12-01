import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { q } from "@/lib/db";
import { dtt } from "@/lib/admin-data";
import Shell from "@/components/admin/Shell";

type Chat = { id: string; created_at: Date; updated_at: Date; lang: string; page: string; source: string; messages: { role: string; text: string }[]; lead_id: number | null };

export default async function Conversas() {
  const user = await requireUser();
  const chats = await q<Chat>("select * from chats order by updated_at desc limit 100");
  return (
    <Shell user={user} active="/admin/conversas/">
      <h1>Conversas da IA</h1>
      <p className="mut">Tudo o que os visitantes perguntaram ao atendimento automático do site. Quando a IA coleta datas e hóspedes, a conversa vira um pedido.</p>
      {chats.length === 0 && <div className="card empty"><p>Nenhuma conversa ainda. Elas aparecem aqui assim que a IA estiver ligada e alguém usar o “Tire suas dúvidas” no site.</p></div>}
      {chats.map((c) => (
        <details key={c.id} className="card">
          <summary>
            <strong>{dtt(c.updated_at)}</strong> · {c.messages.filter((m) => m.role === "user").length} perguntas · {c.source || "—"} · {c.lang.toUpperCase()}
            {c.lead_id && <> · <Link href={`/admin/pedidos/${c.lead_id}/`}>virou pedido</Link></>}
            <br /><span className="mut">{c.messages[0]?.text.slice(0, 140)}</span>
          </summary>
          <div className="chatlog">
            {c.messages.map((m, i) => <p key={i} className={m.role === "user" ? "u" : ""}><strong>{m.role === "user" ? "Visitante" : "IA"}:</strong> {m.text}</p>)}
          </div>
        </details>
      ))}
    </Shell>
  );
}
