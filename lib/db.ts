import { Pool } from "pg";

const g = globalThis as unknown as { __pool?: Pool; __migrated?: Promise<void> };

export function hasDb() {
  return Boolean(process.env.DATABASE_URL);
}

export function pool(): Pool {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL não configurada");
  if (!g.__pool) {
    const url = process.env.DATABASE_URL;
    const internal = /\.railway\.internal|localhost|127\.0\.0\.1/.test(url);
    g.__pool = new Pool({ connectionString: url, max: 5, ssl: internal ? false : { rejectUnauthorized: false } });
  }
  return g.__pool;
}

export async function q<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T[]> {
  await migrate();
  const r = await pool().query(sql, params);
  return r.rows as T[];
}

const SCHEMA = `
create table if not exists settings (key text primary key, value text not null);
create table if not exists users (
  id serial primary key,
  email text unique not null,
  name text not null default '',
  pass_hash text,
  invite_token text unique,
  invite_expires timestamptz,
  created_at timestamptz not null default now()
);
create table if not exists leads (
  id serial primary key,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  pousada text not null,
  name text not null default '',
  phone text not null default '',
  email text not null default '',
  checkin date,
  checkout date,
  guests int,
  message text not null default '',
  status text not null default 'novo',
  value numeric(12,2),
  channel text not null default 'whatsapp',
  source text not null default '',
  utm_source text not null default '',
  utm_medium text not null default '',
  utm_campaign text not null default '',
  referrer text not null default '',
  page text not null default '',
  lang text not null default 'pt',
  notes text not null default ''
);
create index if not exists leads_created on leads (created_at desc);
create table if not exists events (
  id bigserial primary key,
  created_at timestamptz not null default now(),
  type text not null,
  pousada text not null default '',
  channel text not null default '',
  page text not null default '',
  lang text not null default '',
  source text not null default '',
  utm_source text not null default '',
  utm_medium text not null default '',
  utm_campaign text not null default '',
  referrer text not null default ''
);
create table if not exists chats (
  id text primary key,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  lang text not null default 'pt',
  page text not null default '',
  source text not null default '',
  messages jsonb not null default '[]',
  lead_id int
);
create table if not exists stays (
  id serial primary key,
  pousada text not null,
  ref text not null,
  status text not null default '',
  guest text not null default '',
  email text not null default '',
  people int,
  room text not null default '',
  agency text not null default '',
  company text not null default '',
  external_ref text not null default '',
  checkin date,
  checkout date,
  booked_at date,
  nights int,
  total numeric(12,2),
  paid numeric(12,2),
  balance numeric(12,2),
  imported_at timestamptz not null default now(),
  unique (pousada, ref)
);
create table if not exists imports (
  id serial primary key, created_at timestamptz not null default now(), pousada text not null, filename text not null default '',
  rows_read int not null default 0, rows_saved int not null default 0, leads_matched int not null default 0, user_email text not null default ''
);
create index if not exists events_created on events (created_at desc);
`;

export function migrate(): Promise<void> {
  if (!g.__migrated) {
    g.__migrated = pool().query(SCHEMA).then(() => undefined).catch((e) => { g.__migrated = undefined; throw e; });
  }
  return g.__migrated;
}

/** Classifica a origem do visitante a partir do UTM e do referrer. */
export function classifySource(utmSource: string, referrer: string): string {
  const u = (utmSource || "").toLowerCase();
  const r = (referrer || "").toLowerCase();
  if (u) {
    if (/insta/.test(u)) return "Instagram";
    if (/face|fb|meta/.test(u)) return "Facebook";
    if (/google/.test(u)) return "Google Ads";
    return utmSource;
  }
  if (!r) return "Direto";
  if (/google\./.test(r)) return "Google";
  if (/bing\.|duckduckgo|yahoo/.test(r)) return "Outras buscas";
  if (/instagram/.test(r)) return "Instagram";
  if (/facebook|fb\.com/.test(r)) return "Facebook";
  if (/chatgpt|openai|perplexity|claude\.ai|gemini|copilot/.test(r)) return "IA (ChatGPT etc.)";
  if (/wa\.me|whatsapp/.test(r)) return "WhatsApp";
  return "Outros sites";
}

/** Quartos de cada pousada no HotelFlow (base do cálculo de ocupação). */
export const ROOM_COUNT: Record<string, number> = { cordel: 9, praia: 5 };

export const STATUSES = [
  { id: "novo", label: "Novo" },
  { id: "conversa", label: "Em conversa" },
  { id: "orcamento", label: "Orçamento enviado" },
  { id: "reservado", label: "Reservado" },
  { id: "perdido", label: "Perdido" },
] as const;
