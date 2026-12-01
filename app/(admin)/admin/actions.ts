"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { q, STATUSES } from "@/lib/db";
import { endSession, ensureSetupCode, hashPassword, login, newInvite, requireUser, startSession, userCount } from "@/lib/auth";

const s = (f: FormData, k: string, max = 300) => String(f.get(k) ?? "").trim().slice(0, max);
const d = (v: string) => (/^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null);
const n = (v: string) => { const x = Number(v.replace(/\./g, "").replace(",", ".")); return v && Number.isFinite(x) ? x : null; };

export async function loginAction(_: unknown, f: FormData) {
  const u = await login(s(f, "email"), String(f.get("password") ?? ""));
  if (!u) return { error: "E-mail ou senha incorretos." };
  await startSession(u.id);
  redirect("/admin/");
}

export async function logoutAction() {
  await endSession();
  redirect("/admin/login/");
}

export async function setupAction(_: unknown, f: FormData) {
  if ((await userCount()) > 0) return { error: "A conta principal já foi criada. Entre pelo login." };
  const code = await ensureSetupCode();
  if (!code || s(f, "code").toUpperCase() !== code) return { error: "Código de primeiro acesso incorreto. Ele aparece nos logs do Railway." };
  const pw = String(f.get("password") ?? "");
  if (pw.length < 10) return { error: "Use uma senha com pelo menos 10 caracteres." };
  const email = s(f, "email").toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { error: "E-mail inválido." };
  const rows = await q<{ id: number }>(
    "insert into users(email,name,pass_hash) values($1,$2,$3) on conflict (email) do update set pass_hash=excluded.pass_hash, name=excluded.name returning id",
    [email, s(f, "name"), await hashPassword(pw)],
  );
  await q("delete from settings where key='setup_code'");
  await startSession(rows[0].id);
  redirect("/admin/");
}

export async function acceptInviteAction(_: unknown, f: FormData) {
  const token = s(f, "token", 100);
  const pw = String(f.get("password") ?? "");
  if (pw.length < 10) return { error: "Use uma senha com pelo menos 10 caracteres." };
  const rows = await q<{ id: number }>(
    "update users set pass_hash=$2, invite_token=null, invite_expires=null where invite_token=$1 and invite_expires>now() returning id",
    [token, await hashPassword(pw)],
  );
  if (!rows[0]) return { error: "Este convite expirou ou já foi usado. Peça um novo." };
  await startSession(rows[0].id);
  redirect("/admin/");
}

export async function inviteAction(_: unknown, f: FormData) {
  await requireUser();
  const email = s(f, "email").toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { error: "E-mail inválido." };
  const token = await newInvite(email, s(f, "name"));
  revalidatePath("/admin/equipe/");
  return { link: `/admin/convite/${token}/`, email };
}

export async function removeUserAction(f: FormData) {
  const me = await requireUser();
  const id = Number(f.get("id"));
  if (id && id !== me.id) await q("delete from users where id=$1", [id]);
  revalidatePath("/admin/equipe/");
}

function leadFields(f: FormData) {
  const status = s(f, "status");
  return [
    s(f, "pousada") === "praia" ? "praia" : "cordel",
    s(f, "name", 120), s(f, "phone", 40), s(f, "email", 160),
    d(s(f, "checkin")), d(s(f, "checkout")),
    n(s(f, "guests")), STATUSES.some((x) => x.id === status) ? status : "novo",
    n(s(f, "value")), s(f, "notes", 4000), s(f, "source", 60) || "Manual",
  ];
}

export async function saveLeadAction(f: FormData) {
  await requireUser();
  const id = Number(f.get("id"));
  const v = leadFields(f);
  if (id) {
    await q(
      `update leads set pousada=$1,name=$2,phone=$3,email=$4,checkin=$5,checkout=$6,guests=$7,status=$8,value=$9,notes=$10,source=$11,updated_at=now() where id=$12`,
      [...v, id],
    );
  } else {
    const r = await q<{ id: number }>(
      `insert into leads(pousada,name,phone,email,checkin,checkout,guests,status,value,notes,source,channel) values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,'manual') returning id`,
      v,
    );
    redirect(`/admin/pedidos/${r[0].id}/?ok=1`);
  }
  revalidatePath("/admin/pedidos/");
  redirect(`/admin/pedidos/${id}/?ok=1`);
}

export async function setStatusAction(f: FormData) {
  await requireUser();
  const status = s(f, "status");
  if (!STATUSES.some((x) => x.id === status)) return;
  await q("update leads set status=$1, updated_at=now() where id=$2", [status, Number(f.get("id"))]);
  revalidatePath("/admin/pedidos/");
}

export async function deleteLeadAction(f: FormData) {
  await requireUser();
  await q("delete from leads where id=$1", [Number(f.get("id"))]);
  redirect("/admin/pedidos/");
}

export async function importAction(_: unknown, f: FormData) {
  const u = await requireUser();
  const file = f.get("file");
  const pousada = s(f, "pousada") === "praia" ? "praia" : "cordel";
  if (!(file instanceof File) || file.size === 0) return { error: "Escolha o arquivo exportado do HotelFlow." };
  if (file.size > 9_000_000) return { error: "Arquivo grande demais (máximo 9 MB)." };
  try {
    const { importHotelflow } = await import("@/lib/hotelflow");
    const r = await importHotelflow(Buffer.from(await file.arrayBuffer()), pousada, file.name, u.email);
    revalidatePath("/admin/ocupacao/");
    return { ok: `${r.saved} estadias atualizadas da ${pousada === "praia" ? "Estrela Praia" : "Estrela Cordel"}. ${r.matched} pedido(s) do CRM confirmados como reserva.`, warn: r.missing.length ? `Colunas que faltaram no arquivo: ${r.missing.map((m) => ({ guest: "Cliente", room: "Apartamento", agency: "Agência", total: "Total" } as Record<string, string>)[m]).join(", ")}. Marque-as em “Mostrar colunas” na próxima exportação.` : "" };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Não consegui ler o arquivo." };
  }
}

export async function sendSummaryAction() {
  await requireUser();
  const { buildSummary } = await import("@/lib/summary");
  const { sendMail } = await import("@/lib/mail");
  let err = "";
  try {
    const sm = await buildSummary((process.env.CENTRAL_URL || "https://site-pousadas-noronha-production.up.railway.app").replace(/\/$/, ""));
    await sendMail(sm.subject, sm.html);
  } catch (e) { err = e instanceof Error ? e.message.slice(0, 120) : "erro"; }
  redirect(err ? `/admin/resumo/?err=${encodeURIComponent(err)}` : "/admin/resumo/?ok=1");
}

export async function syncNowAction() {
  await requireUser();
  const { syncAll } = await import("@/lib/hotelflow-sync");
  await syncAll();
  revalidatePath("/admin/ocupacao/");
  redirect("/admin/ocupacao/?sync=1");
}
