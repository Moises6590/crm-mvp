import { test } from "node:test";
import assert from "node:assert/strict";
import type { Deal } from "../src/api.js";
import { DEAL_MIME, isDealDrag, planMove } from "../src/dragDrop.js";

const deals: Deal[] = [{ id: 7, title: "Negócio fictício", value: 100, stage: "lead", contact_id: null }];

test("soltar um cartão em outra coluna move o negócio", () => {
  assert.deepEqual(planMove(deals, [DEAL_MIME], "7", "proposal"), { id: 7, stage: "proposal" });
});

test("soltar na mesma coluna não faz nada", () => {
  assert.equal(planMove(deals, [DEAL_MIME], "7", "lead"), null);
});

test("arrastar o que não é cartão é ignorado", () => {
  for (const types of [["text/plain"], ["Files"], ["text/uri-list", "text/plain"], []]) {
    assert.equal(isDealDrag(types), false);
    assert.equal(planMove(deals, types, "7", "won"), null);
  }
});

test("cartão desconhecido ou conteúdo inválido é ignorado", () => {
  for (const payload of ["99", "", "abc", "7.0"]) {
    assert.equal(planMove(deals, [DEAL_MIME], payload, "won"), null);
  }
});
