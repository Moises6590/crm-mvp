import { test } from "node:test";
import { randomUUID } from "node:crypto";
import type { InjectOptions } from "fastify";
import { createUser } from "./auth.js";
import assert from "node:assert/strict";
import { openDb } from "./db.js";
import { buildApp } from "./app.js";
import { seed } from "./seed.js";

async function setup() {
  const db = openDb(":memory:");
  seed(db);
  const app = buildApp(db);
  const password = randomUUID();
  await createUser(db, "teste@crm.example", password);
  const login = await app.inject({ method: "POST", url: "/login", payload: { email: "teste@crm.example", password } });
  const cookie = String(login.headers["set-cookie"]).split(";")[0];
  return { inject: (o: InjectOptions) => app.inject({ ...o, headers: { cookie } }) };
}

test("lista contatos do seed", async () => {
  const res = await (await setup()).inject({ url: "/contacts" });
  assert.equal(res.statusCode, 200);
  assert.equal(res.json().length, 3);
});

test("valida e cria contato", async () => {
  const app = await setup();
  const bad = await app.inject({ method: "POST", url: "/contacts", payload: { name: "" } });
  assert.equal(bad.statusCode, 400);
  const ok = await app.inject({ method: "POST", url: "/contacts", payload: { name: "Davi", email: "davi@davi.example" } });
  assert.equal(ok.statusCode, 201);
  assert.equal(ok.json().name, "Davi");
});

test("move negócio de etapa e resume pipeline", async () => {
  const app = await setup();
  const up = await app.inject({ method: "PATCH", url: "/deals/3", payload: { stage: "won" } });
  assert.equal(up.json().stage, "won");
  const pipe = (await app.inject({ url: "/pipeline" })).json();
  assert.equal(pipe.find((s: any) => s.stage === "won").count, 2);
});

test("registra atividade em negócio", async () => {
  const app = await setup();
  const r = await app.inject({ method: "POST", url: "/deals/1/activities", payload: { type: "call", note: "Primeira ligação" } });
  assert.equal(r.statusCode, 201);
  const list = (await app.inject({ url: "/deals/1/activities" })).json();
  assert.equal(list.length, 1);
});

test("mudar só um campo não apaga os outros", async () => {
  const app = await setup();
  const deal = (await app.inject({ method: "PATCH", url: "/deals/1", payload: { stage: "won" } })).json();
  assert.equal(deal.value, 48000);
  const renamed = (await app.inject({ method: "PATCH", url: "/deals/1", payload: { title: "Novo nome" } })).json();
  assert.equal(renamed.stage, "won");
  assert.equal(renamed.value, 48000);
});
