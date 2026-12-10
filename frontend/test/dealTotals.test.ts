import { test } from "node:test";
import assert from "node:assert/strict";
import type { Deal, Stage } from "../src/api.js";
import { dealTotals } from "../src/dealTotals.js";

const deal = (id: number, stage: Stage, value: number): Deal =>
  ({ id, title: `Negócio fictício ${id}`, value, stage, contact_id: null });

test("soma em aberto (lead, qualificado, proposta) e ganho, e conta todos", () => {
  const deals = [
    deal(1, "lead", 100), deal(2, "qualified", 200), deal(3, "proposal", 300),
    deal(4, "won", 4000), deal(5, "won", 500), deal(6, "lost", 60000),
  ];
  assert.deepEqual(dealTotals(deals), { open: 600, won: 4500, count: 6 });
});

test("funil vazio zera os indicadores", () => {
  assert.deepEqual(dealTotals([]), { open: 0, won: 0, count: 0 });
});
