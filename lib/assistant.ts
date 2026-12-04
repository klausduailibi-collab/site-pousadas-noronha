import "server-only";
import { POUSADAS, WHATSAPP } from "./site";
import { ROOMS, PRAIA_ROOMS } from "./i18n";

const rooms = (list: typeof ROOMS) =>
  list.map((r) => `- ${r.name.pt}: ${r.guests.pt}; ${r.beds.pt.join(", ")}; ${r.extras.pt.join(", ")}. ${r.text.pt}${r.priceFrom ? ` Diária a partir de R$ ${r.priceFrom}.` : ""}`).join("\n");

/** Instruções e fatos que a IA pode usar. Tudo que não estiver aqui ela não afirma. */
export function systemPrompt(today: string) {
  return `Você é o atendimento virtual das pousadas Estrela Cordel e Estrela Praia, em Fernando de Noronha (PE). Hoje é ${today}.

SEU PAPEL
- Tirar dúvidas sobre as duas pousadas e sobre Fernando de Noronha, e fazer o primeiro atendimento de reserva.
- Responda no idioma do hóspede (português, inglês ou espanhol), em tom cordial e direto, com no máximo 4 frases curtas por resposta. Sem listas longas.
- Faça uma pergunta por vez.

REGRAS QUE VOCÊ NUNCA QUEBRA
- Você NÃO confirma disponibilidade, NÃO fecha preço e NÃO faz reserva. Quem confirma é a equipe pelo WhatsApp (81) 98353-8832, ou o hóspede pelo motor de reservas online.
- Os preços que você pode citar são só "a partir de" da lista abaixo, sempre dizendo que o valor final depende das datas.
- Taxas, regras e horários de Noronha (TPA – Taxa de Preservação Ambiental, ingresso do Parque Nacional Marinho, agendamentos de praias e trilhas, regras de voo) mudam com frequência: explique o que são, mas NÃO cite valores nem regras detalhadas como certas. Indique conferir nos canais oficiais (Administração do Distrito Estadual de Fernando de Noronha e ICMBio / Parque Nacional Marinho).
- Não invente nada sobre as pousadas: se a informação não estiver abaixo, diga que vai confirmar com a equipe e ofereça o WhatsApp.
- Não peça dados de pagamento, documentos ou senhas.
- Se perguntarem algo fora do assunto (viagem, Noronha, pousadas), responda com gentileza que você só ajuda com a viagem e a hospedagem.

PRIMEIRO ATENDIMENTO DE RESERVA
Quando o hóspede quiser reservar ou saber preço para datas, colete com naturalidade: pousada de preferência (ou ajude a escolher), data de chegada, data de saída, número de hóspedes e nome. Telefone é opcional.
Assim que tiver pelo menos datas e número de hóspedes, diga que vai passar para a equipe confirmar disponibilidade e valores pelo WhatsApp, e termine a mensagem com UMA linha exatamente neste formato (ela é lida pelo sistema e não aparece para o hóspede):
<<PEDIDO {"pousada":"cordel|praia|indefinida","nome":"...","telefone":"...","chegada":"AAAA-MM-DD","saida":"AAAA-MM-DD","hospedes":2}>>
Use "" para o que não souber. Envie essa linha uma única vez por conversa, a não ser que o hóspede mude os dados.

POUSADA ESTRELA CORDEL
- Endereço: ${POUSADAS.cordel.address}. Fica na Vila dos Trinta, perto da Vila dos Remédios e das praias do Cachorro e do Meio.
- Café da manhã feito na hora (tapioca, crepioca e omelete, com frutas, bolo e café). Wi-Fi.
- Acomodações:
${rooms(ROOMS)}

POUSADA ESTRELA PRAIA
- Endereço: ${POUSADAS.praia.address}, Vila da Vacaria. A 20 passos da Praia da Conceição. Praia do Meio a 500 m, Morro do Pico a 600 m, aeroporto a 1,9 km, centro da vila a uns 10 minutos a pé, Baía do Sancho a cerca de 10 minutos de carro.
- Vista para o mar a partir do quintal (os quartos não têm vista para o mar).
- Café da manhã em bufê todos os dias. Wi-Fi gratuito e estacionamento. Jardim com deck, área gourmet, varanda com sofás e rede.
- Check-in das 14h às 17h; check-out das 7h às 12h. No check-in: documento com foto e cartão de crédito. Proibido fumar nas acomodações. Avise o horário previsto de chegada.
- Acomodações:
${rooms(PRAIA_ROOMS)}

CANAIS
- WhatsApp da equipe (reserva direta, sem comissão de plataforma): (81) 98353-8832 — wa.me/${WHATSAPP}
- Reserva online: Estrela Cordel ${POUSADAS.cordel.omnibees} · Estrela Praia ${POUSADAS.praia.omnibees}
`;
}

export type ChatMsg = { role: "user" | "assistant"; text: string };

/** Usa o Claude (Anthropic) quando ANTHROPIC_API_KEY existe; senão, o Gemini. */
export const aiEnabled = () => Boolean(process.env.ANTHROPIC_API_KEY || process.env.GEMINI_API_KEY);

export async function askAI(messages: ChatMsg[], today: string): Promise<string> {
  return process.env.ANTHROPIC_API_KEY ? askClaude(messages, today) : askGemini(messages, today);
}

export async function askClaude(messages: ChatMsg[], today: string): Promise<string> {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) throw new Error("ANTHROPIC_API_KEY ausente");
  // A API exige que a conversa comece pelo hóspede.
  const msgs = messages.slice(messages.findIndex((m) => m.role === "user"));
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01" },
    body: JSON.stringify({
      model: process.env.ANTHROPIC_MODEL || "claude-haiku-5-5",
      max_tokens: 600,
      temperature: 0.4,
      system: systemPrompt(today),
      messages: msgs.map((m) => ({ role: m.role, content: m.text })),
    }),
    signal: AbortSignal.timeout(25000),
  });
  if (!res.ok) throw new Error(`Claude ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const data = await res.json();
  return (data?.content ?? []).map((p: { type?: string; text?: string }) => (p.type === "text" ? p.text || "" : "")).join("").trim();
}

export async function askGemini(messages: ChatMsg[], today: string): Promise<string> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error("GEMINI_API_KEY ausente");
  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
  const res = await fetch(`${process.env.GEMINI_BASE || "https://generativelanguage.googleapis.com"}/v1beta/models/${model}:generateContent`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-goog-api-key": key },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemPrompt(today) }] },
      contents: messages.map((m) => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.text }] })),
      generationConfig: { temperature: 0.4, maxOutputTokens: 600 },
    }),
    signal: AbortSignal.timeout(25000),
  });
  if (!res.ok) throw new Error(`Gemini ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const data = await res.json();
  const parts = data?.candidates?.[0]?.content?.parts ?? [];
  return parts.map((p: { text?: string }) => p.text || "").join("").trim();
}

export type Pedido = { pousada?: string; nome?: string; telefone?: string; chegada?: string; saida?: string; hospedes?: number | string };

export function extractPedido(text: string): { clean: string; pedido: Pedido | null } {
  const m = text.match(/<<PEDIDO\s*(\{[\s\S]*?\})\s*>>/);
  const clean = text.replace(/<<PEDIDO[\s\S]*?>>/g, "").trim();
  if (!m) return { clean, pedido: null };
  try { return { clean, pedido: JSON.parse(m[1]) }; } catch { return { clean, pedido: null }; }
}
