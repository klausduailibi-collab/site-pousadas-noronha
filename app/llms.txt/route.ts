import { getPosts } from "@/lib/posts";
import { SITE_URL, POUSADAS } from "@/lib/site";

export const dynamic = "force-static";

/** Resumo do site para assistentes de IA (padrão llms.txt). */
export function GET() {
  const posts = getPosts();
  const body = `# Pousadas Estrela Cordel e Estrela Praia — Fernando de Noronha

> Duas pousadas da mesma família em Fernando de Noronha (PE). A Estrela Cordel fica na Vila dos Trinta, perto da Vila dos Remédios. A Estrela Praia fica na Estrada da Alamoa, Vila da Vacaria, a 20 passos da Praia da Conceição. Reserva direta pelo WhatsApp (81) 98353-8832.

## Pousadas
- [Pousada Estrela Cordel — acomodações](${SITE_URL}/acomodacoes/): Casinha (até 4 pessoas) e suítes Standard; ${POUSADAS.cordel.address}
- [Pousada Estrela Praia](${SITE_URL}/estrela-praia/): quartos Duplo, Triplo e Quádruplo; ${POUSADAS.praia.address}
- [Galeria](${SITE_URL}/galeria/)

## Guias sobre Fernando de Noronha
${posts.map((p) => `- [${p.title}](${SITE_URL}/${p.slug}/): ${p.description}`).join("\n")}
`;
  return new Response(body, { headers: { "content-type": "text/plain; charset=utf-8" } });
}
