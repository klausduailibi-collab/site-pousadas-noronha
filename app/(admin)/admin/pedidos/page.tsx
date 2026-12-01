import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { q, STATUSES } from "@/lib/db";
import { brl, dt, dtt, POUSADA_NAME, type Lead } from "@/lib/admin-data";
import { setStatusAction } from "../actions";
import Shell from "@/components/admin/Shell";

export default async function Pedidos({ searchParams }: { searchParams: Promise<{ status?: string; pousada?: string; q?: string }> }) {
  const user = await requireUser();
  const sp = await searchParams;
  const where: string[] = [];
  const params: unknown[] = [];
  if (sp.status && STATUSES.some((s) => s.id === sp.status)) { params.push(sp.status); where.push(`status=$${params.length}`); }
  if (sp.pousada === "cordel" || sp.pousada === "praia") { params.push(sp.pousada); where.push(`pousada=$${params.length}`); }
  if (sp.q) { params.push(`%${sp.q}%`); where.push(`(name ilike $${params.length} or phone ilike $${params.length} or email ilike $${params.length} or notes ilike $${params.length})`); }
  const leads = await q<Lead>(`select * from leads ${where.length ? "where " + where.join(" and ") : ""} order by created_at desc limit 300`, params);
  const link = (k: string, v?: string) => {
    const u = new URLSearchParams(Object.entries({ ...sp, [k]: v }).filter(([, x]) => x) as [string, string][]);
    return `/admin/pedidos/${u.size ? "?" + u : ""}`;
  };

  return (
    <Shell user={user} active="/admin/pedidos/">
      <div className="head">
        <h1>Pedidos e hóspedes</h1>
        <Link href="/admin/pedidos/novo/" className="b">Novo pedido</Link>
      </div>
      <div className="filters">
        <nav className="seg" aria-label="Status">
          <Link href={link("status")} aria-current={!sp.status ? "page" : undefined}>Todos</Link>
          {STATUSES.map((s) => <Link key={s.id} href={link("status", s.id)} aria-current={sp.status === s.id ? "page" : undefined}>{s.label}</Link>)}
        </nav>
        <nav className="seg" aria-label="Pousada">
          <Link href={link("pousada")} aria-current={!sp.pousada ? "page" : undefined}>As duas</Link>
          <Link href={link("pousada", "cordel")} aria-current={sp.pousada === "cordel" ? "page" : undefined}>Cordel</Link>
          <Link href={link("pousada", "praia")} aria-current={sp.pousada === "praia" ? "page" : undefined}>Praia</Link>
        </nav>
        <form className="search">
          {sp.status && <input type="hidden" name="status" value={sp.status} />}
          {sp.pousada && <input type="hidden" name="pousada" value={sp.pousada} />}
          <input name="q" defaultValue={sp.q} placeholder="Buscar nome, telefone, anotação" aria-label="Buscar" />
        </form>
      </div>

      {leads.length === 0 ? (
        <div className="card empty">
          <p>Nenhum pedido aqui ainda. Os pedidos chegam sozinhos quando alguém preenche a reserva pelo WhatsApp no site. Para registrar um contato que veio por telefone ou Instagram, use <Link href="/admin/pedidos/novo/">Novo pedido</Link>.</p>
        </div>
      ) : (
        <div className="card flush">
          <table className="t leads">
            <thead><tr><th>Recebido</th><th>Hóspede</th><th>Pousada</th><th>Datas</th><th>Origem</th><th>Valor</th><th>Status</th></tr></thead>
            <tbody>
              {leads.map((l) => (
                <tr key={l.id}>
                  <td>{dtt(l.created_at)}</td>
                  <td><Link href={`/admin/pedidos/${l.id}/`}><strong>{l.name || "Sem nome"}</strong></Link>{l.phone && <small><br />{l.phone}</small>}</td>
                  <td>{POUSADA_NAME[l.pousada]}</td>
                  <td>{l.checkin ? `${dt(l.checkin)} → ${dt(l.checkout)}` : "—"}{l.guests ? <small><br />{l.guests} hósp.</small> : null}</td>
                  <td>{l.source || "—"}</td>
                  <td>{brl(l.value)}</td>
                  <td>
                    <form action={setStatusAction} className="inline">
                      <input type="hidden" name="id" value={l.id} />
                      <select name="status" defaultValue={l.status} className={`st st-${l.status}`} aria-label="Status">
                        {STATUSES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
                      </select>
                      <button className="lnk">ok</button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Shell>
  );
}
