import "server-only";
import * as XLSX from "xlsx";
import { q } from "./db";

const norm = (s: unknown) => String(s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/** Nomes de coluna do relatório de Estadias do HotelFlow → campo interno. */
const COLS: [string, RegExp][] = [
  ["ref", /^(reserva|n reserva|numero da reserva|codigo|id)$/],
  ["status", /^(estado|estado da reserva|status)$/],
  ["guest", /^(cliente|hospede|nome)$/],
  ["email", /^e ?mail$/],
  ["people", /^(pessoas|hospedes|qtd pessoas)$/],
  ["room", /^(apartamento|uh|quarto|unidade habitacional)$/],
  ["agency", /^(agencia|canal|origem)$/],
  ["company", /^empresa$/],
  ["external_ref", /^referencia$/],
  ["checkin", /^(data de entrada|entrada|check ?in|chegada)$/],
  ["checkout", /^(data de saida|saida|check ?out)$/],
  ["booked_at", /^(data de criacao|criacao|criado em)$/],
  ["nights", /^diarias$/],
  ["balance", /^saldo devedor$/],
  ["paid", /^pago$/],
  ["total", /^(total|valor total)$/],
];

function money(v: unknown): number | null {
  if (typeof v === "number") return v;
  const s = String(v ?? "").replace(/[R$\s]/g, "");
  if (!s) return null;
  const n = Number(s.includes(",") ? s.replace(/\./g, "").replace(",", ".") : s);
  return Number.isFinite(n) ? n : null;
}

function date(v: unknown): string | null {
  if (v instanceof Date && !isNaN(+v)) return v.toISOString().slice(0, 10);
  if (typeof v === "number" && v > 30000 && v < 80000) return new Date(Math.round((v - 25569) * 864e5)).toISOString().slice(0, 10);
  const m = String(v ?? "").match(/(\d{2})\/(\d{2})\/(\d{4})/);
  if (m) return `${m[3]}-${m[2]}-${m[1]}`;
  const iso = String(v ?? "").match(/(\d{4})-(\d{2})-(\d{2})/);
  return iso ? iso[0] : null;
}

const int = (v: unknown) => { const n = parseInt(String(v ?? "").replace(/\D/g, ""), 10); return Number.isFinite(n) ? n : null; };

export type ImportResult = { read: number; saved: number; matched: number; missing: string[]; columns: string[] };

export async function importHotelflow(buf: Buffer, pousada: "cordel" | "praia", filename: string, userEmail: string): Promise<ImportResult> {
  const wb = XLSX.read(buf, { type: "buffer", cellDates: true, codepage: 65001 });
  const sheet = wb.Sheets[wb.SheetNames[0]];
  const grid = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: "", raw: true });
  // acha a linha de cabeçalho (a que tem "Reserva" e uma data de entrada)
  const hi = grid.findIndex((r) => r.some((c) => /^reserva$/.test(norm(c))) && r.some((c) => /entrada|check ?in/.test(norm(c))));
  if (hi < 0) throw new Error("Não encontrei o cabeçalho do relatório. Use o relatório de Estadias do HotelFlow com as colunas Reserva, Data de entrada e Data de saída.");
  const header = grid[hi].map(norm);
  const idx: Record<string, number> = {};
  header.forEach((h, i) => { const hit = COLS.find(([, re]) => re.test(h)); if (hit && idx[hit[0]] === undefined) idx[hit[0]] = i; });
  const want = ["guest", "room", "agency", "total"];
  const missing = want.filter((k) => idx[k] === undefined);
  const get = (r: unknown[], k: string) => (idx[k] === undefined ? "" : r[idx[k]]);

  let read = 0, saved = 0;
  for (const r of grid.slice(hi + 1)) {
    const ref = String(get(r, "ref")).trim();
    if (!ref || !/\d/.test(ref)) continue;
    read++;
    await q(
      `insert into stays(pousada,ref,status,guest,email,people,room,agency,company,external_ref,checkin,checkout,booked_at,nights,total,paid,balance,imported_at)
       values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,now())
       on conflict (pousada,ref) do update set
         status=excluded.status, guest=coalesce(nullif(excluded.guest,''),stays.guest), email=coalesce(nullif(excluded.email,''),stays.email),
         people=coalesce(excluded.people,stays.people), room=coalesce(nullif(excluded.room,''),stays.room), agency=coalesce(nullif(excluded.agency,''),stays.agency),
         company=coalesce(nullif(excluded.company,''),stays.company), external_ref=coalesce(nullif(excluded.external_ref,''),stays.external_ref),
         checkin=coalesce(excluded.checkin,stays.checkin), checkout=coalesce(excluded.checkout,stays.checkout), booked_at=coalesce(excluded.booked_at,stays.booked_at),
         nights=coalesce(excluded.nights,stays.nights), total=coalesce(excluded.total,stays.total), paid=coalesce(excluded.paid,stays.paid),
         balance=coalesce(excluded.balance,stays.balance), imported_at=now()`,
      [pousada, ref, String(get(r, "status")).trim(), String(get(r, "guest")).trim(), String(get(r, "email")).trim(), int(get(r, "people")),
       String(get(r, "room")).trim(), String(get(r, "agency")).trim(), String(get(r, "company")).trim(), String(get(r, "external_ref")).trim(),
       date(get(r, "checkin")), date(get(r, "checkout")), date(get(r, "booked_at")), int(get(r, "nights")),
       money(get(r, "total")), money(get(r, "paid")), money(get(r, "balance"))],
    );
    saved++;
  }

  // Pedidos do CRM que viraram reserva no HotelFlow: mesma pousada, mesma chegada e primeiro nome igual.
  const m = await q<{ n: number }>(
    `with hit as (
       update leads l set status='reservado', value=coalesce(l.value, s.total), updated_at=now(),
              notes = trim(l.notes || E'\\nConfirmado no HotelFlow: reserva ' || s.ref || '.')
       from stays s
       where s.pousada=l.pousada and s.checkin=l.checkin and l.status in ('novo','conversa','orcamento')
         and lower(s.status) not similar to '%(cancel|no show)%'
         and l.name<>'' and lower(s.guest) like lower(split_part(l.name,' ',1)) || '%'
       returning l.id)
     select count(*)::int n from hit`,
  );
  await q("insert into imports(pousada,filename,rows_read,rows_saved,leads_matched,user_email) values($1,$2,$3,$4,$5,$6)",
    [pousada, filename.slice(0, 200), read, saved, m[0].n, userEmail]);
  return { read, saved, matched: m[0].n, missing, columns: header.filter(Boolean) };
}

export async function occupancy(days = 30) {
  return q<{ dia: string; pousada: string; ocupados: number; hospedes: number }>(
    `select to_char(d,'YYYY-MM-DD') as dia, p.pousada,
            count(s.id)::int as ocupados, coalesce(sum(s.people),0)::int as hospedes
     from generate_series((now() at time zone 'America/Sao_Paulo')::date, (now() at time zone 'America/Sao_Paulo')::date + ${days - 1}, interval '1 day') d
     cross join (values ('cordel'),('praia')) p(pousada)
     left join stays s on s.pousada=p.pousada and s.checkin<=d and s.checkout>d and lower(s.status) not similar to '%(cancel|no show|exclu)%'
     group by d, p.pousada order by d, p.pousada`,
  );
}
