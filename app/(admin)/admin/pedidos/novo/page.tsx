import Link from "next/link";
import { requireUser } from "@/lib/auth";
import Shell from "@/components/admin/Shell";
import LeadForm from "@/components/admin/LeadForm";

export default async function Novo() {
  const user = await requireUser();
  return (
    <Shell user={user} active="/admin/pedidos/">
      <p><Link href="/admin/pedidos/" className="lnk">← Pedidos</Link></p>
      <h1>Novo pedido</h1>
      <LeadForm />
    </Shell>
  );
}
