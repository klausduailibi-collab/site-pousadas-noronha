import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { STATUSES } from "@/lib/db";
import { brl, dashboard, dt, POUSADA_NAME } from "@/lib/admin-data";
import Shell from "@/components/admin/Shell";

const PERIODS = [7, 30, 90];

export default async function Painel({ searchParams }: { searchParams: Promise<{ d?: string }> }) {
  const user = await requireUser();
  const sp = await searchParams;
  const days = PERIODS.includes(Number(sp.d)) ? Number(sp.d) : 30;
  const data = await dashboard(days);
  const count = (p: string, c: string) => data.clicks.find((x) => x.pousada === p && x.channel === c)?.n ?? 0;
  const totalClicks = data.clicks.reduce((a, b) => a + b.n, 0);
  const st = (id: string) => data.leadStatus.find((x) => x.status === id);
  const totalLeads = data.leadStatus.reduce((a, b) => a + b.n, 0);
  const booked = st("reservado");
  const max = Math.max(1, ...data.daily.map((d) => d.whatsapp + d.online));

  return (
    <Shell user={user} active="/admin/">
      <div className="head">
        <h1>Painel</h1>
        <nav className="seg" aria-label="Período">
          {PERIODS.map((p) => <Link key={p} href={`/admin/?d=${p}`} aria-current={p === days ? "page" : undefined}>{p} dias</Link>)}
        </nav>
      </div>

      <section className="kpis">
        <div className="kpi"><span>Cliques em reservar</span><strong>{totalClicks}</strong><small>{data.opens} abriram a janela de reserva</small></div>
        <div className="kpi"><span>Pedidos no CRM</span><strong>{totalLeads}</strong><small>{st("novo")?.n ?? 0} ainda sem resposta</small></div>
        <div className="kpi"><span>Reservas fechadas</span><strong>{booked?.n ?? 0}</strong><small>{brl(booked?.total ?? null)} em reservas</small></div>
        <div className="kpi"><span>Taxa de fechamento</span><strong>{totalLeads ? Math.round(((booked?.n ?? 0) / totalLeads) * 100) : 0}%</strong><small>pedidos que viraram reserva</small></div>
      </section>

      <section className="card">
        <h2>Cliques em reservar por dia</h2>
        <div className="bars" role="img" aria-label={`Cliques por dia nos últimos ${days} dias`}>
          {data.daily.map((d) => (
            <div key={d.dia} className="bar" title={`${dt(d.dia)}: ${d.whatsapp} WhatsApp, ${d.online} online`}>
              <i className="b-on" style={{ height: `${(d.online / max) * 100}%` }} />
              <i className="b-wa" style={{ height: `${(d.whatsapp / max) * 100}%` }} />
            </div>
          ))}
        </div>
        <p className="legend"><span className="k-wa" /> WhatsApp <span className="k-on" /> Reserva online (Omnibees)</p>
      </section>

      <div className="grid2">
        <section className="card">
          <h2>Por pousada e canal</h2>
          <table className="t">
            <thead><tr><th>Pousada</th><th>WhatsApp</th><th>Online</th></tr></thead>
            <tbody>
              {["cordel", "praia"].map((p) => <tr key={p}><td>{POUSADA_NAME[p]}</td><td>{count(p, "whatsapp")}</td><td>{count(p, "online")}</td></tr>)}
            </tbody>
          </table>
        </section>
        <section className="card">
          <h2>Funil de pedidos</h2>
          <table className="t">
            <tbody>
              {STATUSES.map((s) => <tr key={s.id}><td><Link href={`/admin/pedidos/?status=${s.id}`}>{s.label}</Link></td><td>{st(s.id)?.n ?? 0}</td></tr>)}
            </tbody>
          </table>
        </section>
      </div>

      <div className="grid2">
        <section className="card">
          <h2>De onde vêm</h2>
          {data.bySource.length === 0 ? <p className="mut">Ainda sem dados no período.</p> : (
            <table className="t">
              <thead><tr><th>Origem</th><th>Cliques</th><th>Pedidos</th><th>Reservas</th></tr></thead>
              <tbody>{data.bySource.map((s) => <tr key={s.source}><td>{s.source || "—"}</td><td>{s.clicks}</td><td>{s.leads}</td><td>{s.reservas}</td></tr>)}</tbody>
            </table>
          )}
        </section>
        <section className="card">
          <h2>Próximas chegadas</h2>
          {data.arrivals.length === 0 ? <p className="mut">Nenhuma reserva com chegada marcada. Ao mudar um pedido para “Reservado” com data de chegada, ele aparece aqui.</p> : (
            <table className="t">
              <tbody>{data.arrivals.map((l) => <tr key={l.id}><td>{dt(l.checkin)}</td><td><Link href={`/admin/pedidos/${l.id}/`}>{l.name || "Sem nome"}</Link></td><td>{POUSADA_NAME[l.pousada]}</td></tr>)}</tbody>
            </table>
          )}
        </section>
      </div>
    </Shell>
  );
}
