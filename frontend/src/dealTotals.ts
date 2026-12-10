import type { Deal, Stage } from "./api";

const OPEN_STAGES: readonly Stage[] = ["lead", "qualified", "proposal"];

const sum = (deals: Deal[]) => deals.reduce((total, d) => total + d.value, 0);

// Indicadores do funil. "Em aberto" é o que ainda não foi ganho nem perdido.
export function dealTotals(deals: Deal[]) {
  return {
    open: sum(deals.filter((d) => OPEN_STAGES.includes(d.stage))),
    won: sum(deals.filter((d) => d.stage === "won")),
    count: deals.length,
  };
}
