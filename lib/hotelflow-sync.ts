import { q } from "./db";

/**
 * Sincronização com o HotelFlow usando o usuário de leitura de cada pousada.
 * Faz login como um navegador (formulário Django), guarda os cookies e lê a mesma API
 * interna que o relatório de Estadias do HotelFlow usa.
 */
const LOGIN = "https://app.hotelflow.com.br/accounts/login/";
const UA = "Mozilla/5.0 (CentralEstrela; sincronizacao de leitura)";
const STATUS: Record<string, string> = { pre: "Previsto", cnf: "Confirmado", cki: "Check-in", cko: "Check-out", can: "Cancelado" };

type Jar = Map<string, string>;
function store(jar: Jar, res: Response) {
  const raw = (res.headers as unknown as { getSetCookie?: () => string[] }).getSetCookie?.() ?? [];
  for (const c of raw) { const [kv] = c.split(";"); const i = kv.indexOf("="); if (i > 0) jar.set(kv.slice(0, i).trim(), kv.slice(i + 1).trim()); }
}
const cookie = (jar: Jar) => [...jar].map(([k, v]) => `${k}=${v}`).join("; ");

async function go(jar: Jar, url: string, init: RequestInit = {}, hops = 6): Promise<{ res: Response; url: string }> {
  let cur = url, opts = init;
  for (let i = 0; i < hops; i++) {
    const res = await fetch(cur, { ...opts, redirect: "manual", headers: { "user-agent": UA, cookie: cookie(jar), ...(opts.headers || {}) }, signal: AbortSignal.timeout(30000) });
    store(jar, res);
    const loc = res.headers.get("location");
    if (res.status >= 300 && res.status < 400 && loc) { cur = new URL(loc, cur).toString(); opts = {}; continue; }
    return { res, url: cur };
  }
  throw new Error("Redirecionamentos demais no HotelFlow");
}

async function login(user: string, pass: string) {
  const jar: Jar = new Map();
  const { res: page } = await go(jar, LOGIN);
  const html = await page.text();
  const token = html.match(/name="csrfmiddlewaretoken" value="([^"]+)"/)?.[1];
  if (!token) throw new Error("Não achei o formulário de login do HotelFlow");
  const body = new URLSearchParams({ csrfmiddlewaretoken: token, username: user, password: pass });
  const { res, url } = await go(jar, LOGIN, { method: "POST", body, headers: { "content-type": "application/x-www-form-urlencoded", referer: LOGIN } });
  const after = await res.text();
  if (/accounts\/login/.test(url) || /id_password/.test(after)) throw new Error("Login recusado pelo HotelFlow (usuário/senha, 2FA ou Geo-Fence)");
  // A conta fica num servidor "cloudNN"; o login pode terminar em app.hotelflow sem redirecionar até lá.
  let base = new URL(url).origin;
  if (!/cloud\d+\./.test(base)) {
    const hit = after.match(/https?:\/\/cloud\d+\.hotelflow\.com\.br/);
    base = hit?.[0] || process.env.HF_HOST || "https://cloud41.hotelflow.com.br";
  }
  const title = (after.match(/<title>([\s\S]*?)<\/title>/)?.[1] || "").replace(/\s+/g, " ").trim();
  console.log(`[central] HotelFlow: login ok, terminou em ${url.replace(/\?.*/, "")} ("${title}"), usando ${base}`);
  return { jar, base };
}

type Raw = { booking_number: string; start_date: string; end_date: string; creation_date: string; pax: number; customer_temp: string; customer_email: string | null;
  travel_agency: string | null; travel_agency_info: string; daily_price: number; balance: number; collected_amount: number; room_uuid: string; company: unknown };

export async function syncHotelflow(pousada: "cordel" | "praia") {
  const user = process.env[pousada === "cordel" ? "HF_CORDEL_USER" : "HF_PRAIA_USER"];
  const pass = process.env[pousada === "cordel" ? "HF_CORDEL_PASS" : "HF_PRAIA_PASS"];
  if (!user || !pass) return { pousada, skipped: true, saved: 0 };
  const { jar, base } = await login(user, pass);
  // abre a tela do relatório antes (o HotelFlow monta o contexto do hotel na sessão)
  const rp = await go(jar, `${base}/reports/booking_report/?report_type=checkin`);
  const rpt = await rp.res.text();
  console.log(`[central] HotelFlow ${pousada}: tela do relatório ${rp.res.status} em ${rp.url.replace(/\?.*/, "")} ("${(rpt.match(/<title>([\s\S]*?)<\/title>/)?.[1] || "").replace(/\s+/g, " ").trim()}")`);
  const apiHint = rpt.match(/["'`](\/api\/v\d\/[a-z_\/]+)/g);
  if (apiHint) console.log(`[central] HotelFlow ${pousada}: APIs citadas na tela: ${[...new Set(apiHint)].slice(0, 8).join(" ")}`);

  // nomes dos quartos (room_uuid → nome)
  const rooms = new Map<string, string>();
  const rl = await (await go(jar, `${base}/rooms/room/list/`)).res.text();
  for (const tr of rl.split(/<tr[\s>]/).slice(1)) {
    const uuid = tr.match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/)?.[0];
    const cells = [...tr.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((m) => m[1].replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim()).filter(Boolean);
    const name = cells.find((c) => /\d|casinha|apt|quarto/i.test(c));
    if (uuid && name) rooms.set(uuid, name);
  }

  const d = (n: number) => { const x = new Date(Date.now() + n * 864e5); return x.toISOString().slice(0, 10); };
  let saved = 0;
  for (const code of Object.keys(STATUS)) {
    for (let page = 1; page <= 30; page++) {
      const url = `${base}/api/v1/booking_list_report/?filter_status=${code}&date_type=start_date&start_date=${d(-60)}&end_date=${d(365)}&paginate=true&type=&page=${page}&username=${encodeURIComponent(user)}`;
      const { res, url: final } = await go(jar, url, { headers: { accept: "application/json", "x-requested-with": "XMLHttpRequest", referer: `${base}/reports/booking_report/?report_type=checkin` } });
      if (!res.ok) {
        const t = (await res.text()).replace(/\s+/g, " ").slice(0, 160);
        throw new Error(`HotelFlow respondeu ${res.status} no relatório (${new URL(final).host}${new URL(final).pathname}): ${t}`);
      }
      const j = await res.json() as { reservation_list: Raw[]; total_pages?: number };
      for (const b of j.reservation_list || []) {
        if (!b.booking_number) continue;
        const nights = Math.max(0, Math.round((Date.parse(b.end_date) - Date.parse(b.start_date)) / 864e5));
        await q(
          `insert into stays(pousada,ref,status,guest,email,people,room,agency,checkin,checkout,booked_at,nights,total,paid,balance,imported_at)
           values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,now())
           on conflict (pousada,ref) do update set status=excluded.status, guest=excluded.guest, email=coalesce(nullif(excluded.email,''),stays.email), people=excluded.people,
             room=excluded.room, agency=excluded.agency, checkin=excluded.checkin, checkout=excluded.checkout, booked_at=excluded.booked_at, nights=excluded.nights,
             total=excluded.total, paid=excluded.paid, balance=excluded.balance, imported_at=now()`,
          [pousada, String(b.booking_number), STATUS[code], b.customer_temp || "", b.customer_email || "", b.pax ?? null, rooms.get(b.room_uuid) || "",
           b.travel_agency || "", b.start_date, b.end_date, b.creation_date || null, nights,
           b.daily_price != null ? Number(b.daily_price) * nights : null, b.collected_amount ?? null, b.balance ?? null],
        );
        saved++;
      }
      if (!j.total_pages || page >= j.total_pages) break;
    }
  }
  return { pousada, skipped: false, saved };
}

/** Sincroniza as duas pousadas, confirma pedidos do CRM e registra o resultado. */
export async function syncAll() {
  const out: string[] = [];
  for (const p of ["cordel", "praia"] as const) {
    try {
      const r = await syncHotelflow(p);
      if (!r.skipped) {
        await q("insert into imports(pousada,filename,rows_read,rows_saved,leads_matched,user_email) values($1,'sincronização automática',$2,$2,0,'automático')", [p, r.saved]);
        out.push(`${p}: ${r.saved} estadias`);
      }
    } catch (e) {
      out.push(`${p}: erro — ${e instanceof Error ? e.message : e}`);
    }
  }
  await q(
    `update leads l set status='reservado', value=coalesce(l.value, s.total), updated_at=now(),
            notes = trim(l.notes || E'\\nConfirmado no HotelFlow: reserva ' || s.ref || '.')
     from stays s
     where s.pousada=l.pousada and s.checkin=l.checkin and l.status in ('novo','conversa','orcamento')
       and s.status <> 'Cancelado' and l.name<>'' and lower(s.guest) like lower(split_part(l.name,' ',1)) || '%'`,
  );
  const msg = `${new Date().toISOString()} · ${out.join(" · ") || "sem credenciais configuradas"}`;
  await q("insert into settings(key,value) values('hf_last_sync',$1) on conflict (key) do update set value=excluded.value", [msg]);
  return msg;
}
