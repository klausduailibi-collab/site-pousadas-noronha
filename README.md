# Site Estrela Cordel & Estrela Praia

Next.js 15 (App Router). PT na raiz, EN em /en, ES em /es. Blog em PT (`content/posts.json`, migrado do WordPress).

- `npm run build && npm start` (Railway usa `PORT`).
- Variáveis: `SITE_URL` (padrão https://pousadaestrelacordel.com.br), `ALLOW_INDEXING=true` só no domínio oficial.
- Reservas: diálogo com WhatsApp (tarifa direta) ou motor Omnibees de cada pousada (`lib/site.ts`).
