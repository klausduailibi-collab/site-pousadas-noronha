import { headers } from "next/headers";
import { requireUser } from "@/lib/auth";
import { q } from "@/lib/db";
import { dtt } from "@/lib/admin-data";
import { removeUserAction } from "../actions";
import Shell from "@/components/admin/Shell";
import { InviteForm } from "@/components/admin/AuthForms";

export default async function Equipe() {
  const user = await requireUser();
  const h = await headers();
  const origin = `${h.get("x-forwarded-proto") || "https"}://${h.get("host")}`;
  const users = await q<{ id: number; email: string; name: string; pass_hash: string | null; created_at: Date }>("select id,email,name,pass_hash,created_at from users order by created_at");
  return (
    <Shell user={user} active="/admin/equipe/">
      <h1>Equipe</h1>
      <div className="card flush">
        <table className="t">
          <thead><tr><th>Nome</th><th>E-mail</th><th>Situação</th><th>Desde</th><th /></tr></thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td>{u.name || "—"}</td><td>{u.email}</td><td>{u.pass_hash ? "Ativo" : "Convite pendente"}</td><td>{dtt(u.created_at)}</td>
                <td>{u.id !== user.id && <form action={removeUserAction}><input type="hidden" name="id" value={u.id} /><button className="lnk">Remover</button></form>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <InviteForm origin={origin} />
    </Shell>
  );
}
