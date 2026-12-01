import { STATUSES } from "@/lib/db";
import { iso, type Lead } from "@/lib/admin-data";
import { saveLeadAction } from "@/app/(admin)/admin/actions";

export default function LeadForm({ lead }: { lead?: Lead }) {
  return (
    <form action={saveLeadAction} className="card form">
      {lead && <input type="hidden" name="id" value={lead.id} />}
      <div className="grid3">
        <label>Pousada
          <select name="pousada" defaultValue={lead?.pousada || "cordel"}>
            <option value="cordel">Estrela Cordel</option>
            <option value="praia">Estrela Praia</option>
          </select>
        </label>
        <label>Status
          <select name="status" defaultValue={lead?.status || "novo"}>
            {STATUSES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
          </select>
        </label>
        <label>Origem<input name="source" defaultValue={lead?.source || "Manual"} /></label>
        <label>Nome<input name="name" defaultValue={lead?.name} /></label>
        <label>WhatsApp / telefone<input name="phone" defaultValue={lead?.phone} /></label>
        <label>E-mail<input name="email" type="email" defaultValue={lead?.email} /></label>
        <label>Chegada<input name="checkin" type="date" defaultValue={iso(lead?.checkin ?? null)} /></label>
        <label>Saída<input name="checkout" type="date" defaultValue={iso(lead?.checkout ?? null)} /></label>
        <label>Hóspedes<input name="guests" type="number" min={1} defaultValue={lead?.guests ?? ""} /></label>
        <label>Valor da reserva (R$)<input name="value" inputMode="decimal" defaultValue={lead?.value ? Number(lead.value).toFixed(2).replace(".", ",") : ""} /></label>
      </div>
      <label>Anotações<textarea name="notes" rows={5} defaultValue={lead?.notes} placeholder="Ex.: pediu orçamento para o Quarto Triplo; mandar opção com transfer." /></label>
      <button className="b">{lead ? "Salvar alterações" : "Criar pedido"}</button>
    </form>
  );
}
