import { test } from "node:test";
import assert from "node:assert/strict";
import { buildApp } from "../../backend/src/app.js";
import { openDb } from "../../backend/src/db.js";
import { seed } from "../../backend/src/seed.js";
import { api } from "../src/api.js";

// Roda o cliente do front contra a API real, com banco em memória.
test("excluir contato pelo cliente do front", async (t) => {
  const db = openDb(":memory:");
  seed(db);
  const app = buildApp(db);
  const base = await app.listen({ port: 0, host: "127.0.0.1" });
  const realFetch = globalThis.fetch;
  t.after(async () => { globalThis.fetch = realFetch; await app.close(); });
  globalThis.fetch = (url, init) => realFetch(base + String(url).replace(/^\/api/, ""), init);

  await api.deleteContact(1);
  assert.equal((await api.contacts()).length, 2);
});

test("empresas: criar, editar, vincular contato e excluir", async (t) => {
  const db = openDb(":memory:");
  seed(db);
  const app = buildApp(db);
  const base = await app.listen({ port: 0, host: "127.0.0.1" });
  const realFetch = globalThis.fetch;
  t.after(async () => { globalThis.fetch = realFetch; await app.close(); });
  globalThis.fetch = (url, init) => realFetch(base + String(url).replace(/^\/api/, ""), init);

  const company = await api.createCompany({ name: "Teste SA", industry: null, website: null });
  const edited = await api.updateCompany(company.id, { name: "Teste Ltda", industry: "Varejo", website: null });
  assert.equal(edited.name, "Teste Ltda");
  assert.equal(edited.industry, "Varejo");

  const contact = await api.createContact({ name: "Davi", company_id: company.id });
  assert.equal(contact.company_id, company.id);

  await api.deleteCompany(company.id);
  assert.ok(!(await api.companies()).some((c) => c.id === company.id));
  // O contato continua existindo, sem empresa.
  assert.equal((await api.contacts()).find((c) => c.id === contact.id)?.company_id, null);
});
