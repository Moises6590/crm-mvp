import type { Deal, Stage } from "./api";

// Tipo próprio no dataTransfer: distingue um cartão de textos, links e arquivos.
export const DEAL_MIME = "application/x-crm-deal";

export const isDealDrag = (types: readonly string[]) => types.includes(DEAL_MIME);

// Decide o que um "soltar" faz: o movimento a aplicar, ou null para ignorar.
export function planMove(deals: Deal[], types: readonly string[], payload: string, target: Stage): { id: number; stage: Stage } | null {
  if (!isDealDrag(types)) return null;
  const deal = deals.find((d) => String(d.id) === payload);
  if (!deal || deal.stage === target) return null;
  return { id: deal.id, stage: target };
}
