import { test } from "node:test";
import assert from "node:assert/strict";
import { openDb } from "./db.js";
import { buildApp } from "./app.js";
import { seed } from "./seed.js";

function setup() {
  const db = openDb(":memory:");
  seed(db);
  return buildApp(db);
}

test("lista contatos do seed", async () => {
  const res = await setup().inject({ url: "/contacts" });
  assert.equal(res.statusCode, 200);
  assert.equal(res.json().length, 3);
});

test("valida e cria contato", async () => {
  const app = setup();
  const bad = await app.inject({ method: "POST", url: "/contacts", payload: { name: "" } });
  assert.equal(bad.statusCode, 400);
  const ok = await app.inject({ method: "POST", url: "/contacts", payload: { name: "Davi", email: "davi@davi.example" } });
  assert.equal(ok.statusCode, 201);
  assert.equal(ok.json().name, "Davi");
});

test("move negócio de etapa e resume pipeline", async () => {
  const app = setup();
  const up = await app.inject({ method: "PATCH", url: "/deals/3", payload: { stage: "won" } });
  assert.equal(up.json().stage, "won");
  const pipe = (await app.inject({ url: "/pipeline" })).json();
  assert.equal(pipe.find((s: any) => s.stage === "won").count, 2);
});

test("registra atividade em negócio", async () => {
  const app = setup();
  const r = await app.inject({ method: "POST", url: "/deals/1/activities", payload: { type: "call", note: "Primeira ligação" } });
  assert.equal(r.statusCode, 201);
  const list = (await app.inject({ url: "/deals/1/activities" })).json();
  assert.equal(list.length, 1);
});
