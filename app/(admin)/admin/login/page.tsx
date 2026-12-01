import { redirect } from "next/navigation";
import { hasDb } from "@/lib/db";
import { currentUser, userCount } from "@/lib/auth";
import { LoginForm } from "@/components/admin/AuthForms";

export default async function Login() {
  if (!hasDb()) return <div className="center"><p className="card auth">O banco de dados ainda não foi ligado a este site.</p></div>;
  if ((await userCount()) === 0) redirect("/admin/setup/");
  if (await currentUser()) redirect("/admin/");
  return <div className="center"><LoginForm /></div>;
}
