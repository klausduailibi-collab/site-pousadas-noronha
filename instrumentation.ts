export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || !process.env.DATABASE_URL) return;
  try {
    const { migrate } = await import("./lib/db");
    await migrate();
    const { ensureSetupCode } = await import("./lib/auth.boot");
    const code = await ensureSetupCode();
    if (code) console.log(`\n[central] Nenhum usuário ainda. Código de primeiro acesso: ${code}\n[central] Abra /admin/setup/ e use este código.\n`);
    else console.log("[central] Banco pronto.");
  } catch (e) {
    console.error("[central] Falha ao preparar o banco:", e);
  }
}
