export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || !process.env.DATABASE_URL) return;
  try {
    const { migrate, q } = await import("./lib/db");
    await migrate();
    const { ensureSetupCode } = await import("./lib/auth.boot");
    const code = await ensureSetupCode();
    if (code) console.log(`\n[central] Nenhum usuário ainda. Código de primeiro acesso: ${code}\n[central] Abra /admin/setup/ e use este código.\n`);
    else console.log("[central] Banco pronto.");

    // Resumo diário por e-mail às 7h30 (horário de Noronha/Recife = Brasília).
    const tick = async () => {
      try {
        const { mailReady, sendMail } = await import("./lib/mail");
        if (!mailReady()) return;
        const now = new Date(new Date().toLocaleString("en-US", { timeZone: "America/Sao_Paulo" }));
        const day = now.toISOString().slice(0, 10);
        if (now.getHours() * 60 + now.getMinutes() < 7 * 60 + 30) return;
        const done = await q<{ value: string }>("select value from settings where key='summary_last'");
        if (done[0]?.value === day) return;
        await q("insert into settings(key,value) values('summary_last',$1) on conflict (key) do update set value=excluded.value", [day]);
        const { buildSummary } = await import("./lib/summary");
        const s = await buildSummary((process.env.CENTRAL_URL || "https://site-pousadas-noronha-production.up.railway.app").replace(/\/$/, ""));
        await sendMail(s.subject, s.html);
        console.log("[central] Resumo diário enviado.");
      } catch (e) {
        console.error("[central] Falha no resumo diário:", e);
      }
    };
    setInterval(tick, 10 * 60_000);
    setTimeout(tick, 30_000);
  } catch (e) {
    console.error("[central] Falha ao preparar o banco:", e);
  }
}
