"use client";
import { useActionState } from "react";
import { importAction } from "@/app/(admin)/admin/actions";

type St = { error?: string; ok?: string; warn?: string } | undefined;

export default function ImportForm() {
  const [st, act, pending] = useActionState<St, FormData>(importAction, undefined);
  return (
    <form action={act} className="card form">
      <h2>Importar do HotelFlow</h2>
      <ol className="mut steps">
        <li>No HotelFlow: <strong>Relatórios → Hospedagem → Filtro Personalizado</strong>. Período: hoje até daqui a 6 meses (ou o período que quiser atualizar).</li>
        <li>Em <strong>Mostrar colunas</strong>, marque todas.</li>
        <li><strong>Gerar Relatório → Excel</strong> e suba o arquivo aqui, escolhendo a pousada certa. Pode subir quantas vezes quiser: a central atualiza sem duplicar.</li>
      </ol>
      <div className="grid2">
        <label>Pousada
          <select name="pousada" defaultValue="cordel"><option value="cordel">Estrela Cordel</option><option value="praia">Estrela Praia</option></select>
        </label>
        <label>Arquivo (Excel ou CSV)<input type="file" name="file" accept=".xlsx,.xls,.csv" required /></label>
      </div>
      {st?.error && <p className="err" role="alert">{st.error}</p>}
      {st?.ok && <p className="ok" role="status">{st.ok}</p>}
      {st?.warn && <p className="mut">{st.warn}</p>}
      <button className="b" disabled={pending}>{pending ? "Importando…" : "Importar"}</button>
    </form>
  );
}
