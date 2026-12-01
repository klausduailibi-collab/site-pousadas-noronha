import { randomBytes } from "node:crypto";
import { q } from "./db";

export async function userCount(): Promise<number> {
  const r = await q<{ n: string }>("select count(*)::text as n from users where pass_hash is not null");
  return Number(r[0].n);
}

/**
 * Código de primeiro acesso: só existe enquanto não há nenhum usuário.
 * É gerado no servidor e aparece apenas nos logs do Railway — quem tem acesso ao Railway cria a primeira conta.
 */
export async function ensureSetupCode(): Promise<string | null> {
  if ((await userCount()) > 0) return null;
  const rows = await q<{ value: string }>("select value from settings where key='setup_code'");
  if (rows[0]) return rows[0].value;
  const code = randomBytes(5).toString("hex").toUpperCase();
  await q("insert into settings(key,value) values('setup_code',$1) on conflict (key) do nothing", [code]);
  return code;
}

