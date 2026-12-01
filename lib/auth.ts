import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { randomBytes, scrypt as _scrypt, timingSafeEqual, createHmac } from "node:crypto";
import { promisify } from "node:util";
import { q } from "./db";

const scrypt = promisify(_scrypt) as (p: string, s: Buffer, n: number) => Promise<Buffer>;
const COOKIE = "central_sess";
const DAYS = 14;

export type User = { id: number; email: string; name: string };

/** Segredo de sessão gerado pelo próprio app e guardado no banco — ninguém precisa digitá-lo. */
async function secret(): Promise<string> {
  const rows = await q<{ value: string }>("select value from settings where key='session_secret'");
  if (rows[0]) return rows[0].value;
  const s = randomBytes(32).toString("hex");
  await q("insert into settings(key,value) values('session_secret',$1) on conflict (key) do nothing", [s]);
  const again = await q<{ value: string }>("select value from settings where key='session_secret'");
  return again[0].value;
}

export async function hashPassword(pw: string): Promise<string> {
  const salt = randomBytes(16);
  const h = await scrypt(pw, salt, 64);
  return `${salt.toString("hex")}:${h.toString("hex")}`;
}

async function checkPassword(pw: string, stored: string): Promise<boolean> {
  const [s, h] = stored.split(":");
  if (!s || !h) return false;
  const got = await scrypt(pw, Buffer.from(s, "hex"), 64);
  const want = Buffer.from(h, "hex");
  return got.length === want.length && timingSafeEqual(got, want);
}

async function sign(payload: string) {
  return createHmac("sha256", await secret()).update(payload).digest("hex");
}

export async function startSession(userId: number) {
  const exp = Date.now() + DAYS * 864e5;
  const payload = `${userId}.${exp}`;
  const jar = await cookies();
  jar.set(COOKIE, `${payload}.${await sign(payload)}`, {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: DAYS * 86400,
  });
}

export async function endSession() {
  (await cookies()).delete(COOKIE);
}

export async function currentUser(): Promise<User | null> {
  const raw = (await cookies()).get(COOKIE)?.value;
  if (!raw) return null;
  const [id, exp, sig] = raw.split(".");
  if (!id || !exp || !sig || Number(exp) < Date.now()) return null;
  const want = await sign(`${id}.${exp}`);
  if (want.length !== sig.length || !timingSafeEqual(Buffer.from(want), Buffer.from(sig))) return null;
  const rows = await q<User>("select id,email,name from users where id=$1 and pass_hash is not null", [Number(id)]);
  return rows[0] ?? null;
}

export async function requireUser(): Promise<User> {
  const u = await currentUser();
  if (!u) redirect("/admin/login/");
  return u;
}

export async function login(email: string, pw: string): Promise<User | null> {
  const rows = await q<User & { pass_hash: string | null }>("select id,email,name,pass_hash from users where lower(email)=lower($1)", [email.trim()]);
  const u = rows[0];
  if (!u?.pass_hash) return null;
  if (!(await checkPassword(pw, u.pass_hash))) return null;
  return { id: u.id, email: u.email, name: u.name };
}

export { userCount, ensureSetupCode } from "./auth.boot";

export async function newInvite(email: string, name: string): Promise<string> {
  const token = randomBytes(24).toString("base64url");
  await q(
    `insert into users(email,name,invite_token,invite_expires) values(lower($1),$2,$3,now()+interval '7 days')
     on conflict (email) do update set invite_token=excluded.invite_token, invite_expires=excluded.invite_expires, name=excluded.name`,
    [email.trim(), name.trim(), token],
  );
  return token;
}
