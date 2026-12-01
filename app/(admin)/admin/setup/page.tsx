import { redirect } from "next/navigation";
import { hasDb } from "@/lib/db";
import { ensureSetupCode, userCount } from "@/lib/auth";
import { SetupForm } from "@/components/admin/AuthForms";

export default async function Setup() {
  if (!hasDb()) return <div className="center"><p className="card auth">O banco de dados ainda não foi ligado a este site.</p></div>;
  if ((await userCount()) > 0) redirect("/admin/login/");
  const code = await ensureSetupCode();
  if (code) console.log(`[central] Código de primeiro acesso: ${code}`);
  return <div className="center"><SetupForm /></div>;
}
