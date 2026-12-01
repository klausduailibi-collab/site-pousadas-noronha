import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { q, ROOM_COUNT } from "@/lib/db";
import { brl, dt, dtt, POUSADA_NAME } from "@/lib/admin-data";
import { occupancy } from "@/lib/hotelflow";
import Shell from "@/components/admin/Shell";
import ImportForm from "@/components/admin/ImportForm";
import { syncNowAction } from "../actions";

type Stay = { id: number; pousada: string; ref: string; status: string; guest: string; people: number | null; room: string; agency: string; checkin: Date; checkout: Date; total: string | null; balance: string | null };
const ACTIVE = "lower(status) not similar to '%(cancel|no show|exclu)%'";
const wd = (iso: string) => new Date(iso + "T12:00:00").toLocaleDateString("pt-BR", { weekday: "short" }).replace(".", "");

export default async function Ocupacao() {
  const user = await requireUser();
  const sync = await q<{ value: string }>("select value from settings where key='hf_last_sync'");
  const [occ, arrivals, agencies, carteira, last] = await Promise.all([
    occupancy(30),
    q<Stay>(`select * from stays where ${ACTIVE} and checkin >= (now() at time zone 'America/Sao_Paulo')::date order by checkin, pousada limit 12`),
    q<{ agency: string; n: number; total: string | null }>(`select coalesce(nullif(agency,''),'Direto / sem agência') agency, count(*)::int n, sum(total)::text total from stays where ${ACTIVE} and checkout >= (now() at time zone 'America/Sao_Paulo')::date group by 1 order by 2 desc`),
    q<{ pousada: string; total: string | null; saldo: string | null; n: number }>(`select pousada, sum(total)::text total, sum(balance)::text saldo, count(*)::int n from stays where ${ACTIVE} and checkout >= (now() at time zone 'America/Sao_Paulo')::date group by 1`),
    q<{ pousada: string; created_at: Date; rows_saved: number; user_email: string }>(`select distinct on (pousada) pousada, created_at, rows_saved, user_email from imports order by pousada, created_at desc`),
  ]);
  const days = [...new Set(occ.map((o) => o.dia))];
  const cell = (d: string, p: string) => occ.find((o) => o.dia === d && o.pousada === p)?.ocupados ?? 0;
  const pct = (p: string, n: number) => {
    const ds = days.slice(0, n);
    return Math.round((ds.reduce((a, d) => a + cell(d, p), 0) / (ds.length * ROOM_COUNT[p])) * 100);
  };
  const hasData = carteira.length > 0 || last.length > 0;

  return (
    <Shell user={user} active="/admin/ocupacao/">
      <div className="head">
        <h1>Ocupação</h1>
        {(process.env.HF_CORDEL_USER || process.env.HF_PRAIA_USER) && <form action={syncNowAction}><button className="b ghost">Sincronizar com o HotelFlow agora</button></form>}
      </div>
      {sync[0] && <p className="mut">Última sincronização automática: {sync[0].value.replace(/^(\S+) ·/, (_, d) => new Date(d).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" }) + " ·")}</p>}
      {!hasData && <div className="card empty"><p>Ainda não há dados do HotelFlow. Importe o relatório de Estadias logo abaixo para ver a ocupação dos próximos 30 dias, as chegadas e o faturamento em carteira.</p></div>}
      {hasData && (
        <>
          <section className="kpis">
            {(["cordel", "praia"] as const).map((p) => (
              <div key={p} className="kpi">
                <span>{POUSADA_NAME[p]} · próximos 7 dias</span>
                <strong>{pct(p, 7)}%</strong>
                <small>30 dias: {pct(p, 30)}% · {ROOM_COUNT[p]} quartos</small>
              </div>
            ))}
            {(["cordel", "praia"] as const).map((p) => {
              const c = carteira.find((x) => x.pousada === p);
              return (
                <div key={p + "r"} className="kpi">
                  <span>{POUSADA_NAME[p]} · em carteira</span>
                  <strong>{brl(c?.total ?? 0)}</strong>
                  <small>{c?.n ?? 0} reservas · {brl(c?.saldo ?? 0)} a receber</small>
                </div>
              );
            })}
          </section>

          <section className="card flush">
            <table className="t occ">
              <thead><tr><th>Próximos 30 dias</th>{days.map((d) => <th key={d}><small>{wd(d)}</small><br />{d.slice(8)}/{d.slice(5, 7)}</th>)}</tr></thead>
              <tbody>
                {(["cordel", "praia"] as const).map((p) => (
                  <tr key={p}>
                    <td>{POUSADA_NAME[p]}</td>
                    {days.map((d) => {
                      const n = cell(d, p), r = n / ROOM_COUNT[p];
                      return <td key={d} className={`oc ${r >= 1 ? "full" : r >= 0.7 ? "high" : r > 0 ? "mid" : "zero"}`} title={`${n} de ${ROOM_COUNT[p]} quartos`}>{n}</td>;
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="legend pad">Número de quartos ocupados por noite. <span className="k full" /> lotado <span className="k high" /> 70% ou mais <span className="k mid" /> com hóspedes <span className="k zero" /> vazio</p>
          </section>

          <div className="grid2">
            <section className="card">
              <h2>Próximas chegadas</h2>
              <table className="t">
                <tbody>{arrivals.map((s) => <tr key={s.id}><td>{dt(s.checkin)}</td><td>{s.guest || s.ref}<small><br />{s.room} · {s.people ?? "?"} hósp.</small></td><td>{POUSADA_NAME[s.pousada]}</td><td>{brl(s.total)}</td></tr>)}</tbody>
              </table>
            </section>
            <section className="card">
              <h2>Por canal de venda</h2>
              <table className="t">
                <thead><tr><th>Canal</th><th>Reservas</th><th>Valor</th></tr></thead>
                <tbody>{agencies.map((a) => <tr key={a.agency}><td>{a.agency}</td><td>{a.n}</td><td>{brl(a.total)}</td></tr>)}</tbody>
              </table>
              <p className="mut">Reservas ativas com saída de hoje em diante. Compare com o que entra direto pelo site em <Link href="/admin/">Painel</Link>.</p>
            </section>
          </div>
        </>
      )}
      <ImportForm />
      {last.length > 0 && <p className="mut">Última importação: {last.map((l) => `${POUSADA_NAME[l.pousada]} em ${dtt(l.created_at)} (${l.rows_saved} estadias, por ${l.user_email})`).join(" · ")}</p>}
    </Shell>
  );
}
