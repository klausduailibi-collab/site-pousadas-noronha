import Link from "next/link";
import type { User } from "@/lib/auth";
import { logoutAction } from "@/app/(admin)/admin/actions";

const NAV = [
  { href: "/admin/", label: "Painel" },
  { href: "/admin/ocupacao/", label: "Ocupação" },
  { href: "/admin/pedidos/", label: "Pedidos e hóspedes" },
  { href: "/admin/conversas/", label: "Conversas da IA" },
  { href: "/admin/resumo/", label: "Resumo" },
  { href: "/admin/equipe/", label: "Equipe" },
];

export default function Shell({ user, active, children }: { user: User; active: string; children: React.ReactNode }) {
  return (
    <div className="shell">
      <header className="adm-top">
        <Link href="/admin/" className="adm-brand"><span aria-hidden="true">★</span> Central <em>Estrela</em></Link>
        <nav className="adm-nav" aria-label="Central">
          {NAV.map((n) => <Link key={n.href} href={n.href} aria-current={active === n.href ? "page" : undefined}>{n.label}</Link>)}
          <a href="/" target="_blank" rel="noopener">Ver site</a>
        </nav>
        <form action={logoutAction} className="adm-user">
          <span>{user.name || user.email}</span>
          <button type="submit" className="lnk">Sair</button>
        </form>
      </header>
      <main className="adm-main">{children}</main>
    </div>
  );
}
