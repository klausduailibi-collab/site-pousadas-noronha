import { q } from "@/lib/db";
import { InviteAcceptForm } from "@/components/admin/AuthForms";

export default async function Invite({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const rows = await q<{ email: string }>("select email from users where invite_token=$1 and invite_expires>now()", [token]);
  return (
    <div className="center">
      {rows[0] ? <InviteAcceptForm token={token} email={rows[0].email} /> : <p className="card auth">Este convite expirou ou já foi usado. Peça um novo para quem administra a central.</p>}
    </div>
  );
}
