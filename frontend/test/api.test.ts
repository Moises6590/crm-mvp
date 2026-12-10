import { test, type TestContext } from "node:test";
import { randomUUID } from "node:crypto";
import { createUser } from "../../backend/src/auth.js";
import assert from "node:assert/strict";
import { buildApp } from "../../backend/src/app.js";
import { openDb } from "../../backend/src/db.js";
import { seed } from "../../backend/src/seed.js";
import { api, onSessionExpired } from "../src/api.js";

// Roda o cliente do front contra a API real, com banco em memória.
// Sobe a API com um usuário de teste, entra pelo cliente do front e guarda o cookie.
async function start(t: TestContext) {
  const db = openDb(":memory:");
  seed(db);
  const password = randomUUID();
  await createUser(db, "teste@crm.example", password);
  const app = buildApp(db);
  const base = await app.listen({ port: 0, host: "127.0.0.1" });
  const realFetch = globalThis.fetch;
  t.after(async () => { globalThis.fetch = realFetch; await app.close(); });
  let cookie = "";
  globalThis.fetch = async (url, init) => {
    const res = await realFetch(base + String(url).replace(/^\/api/, ""), { ...init, headers: { ...init?.headers, cookie } });
    cookie = res.headers.get("set-cookie")?.split(";")[0] ?? cookie;
    return res;
  };
  await api.login("teste@crm.example", password);
}

test("excluir contato pelo cliente do front", async (t) => {
  await start(t);

  await api.deleteContact(1);
  assert.equal((await api.contacts()).length, 2);
});

test("empresas: criar, editar, vincular contato e excluir", async (t) => {
  await start(t);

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

test("importar CSV pelo cliente do front", async (t) => {
  await start(t);

  const result = await api.importContacts("nome;email\nDavi;davi@davi.example\nAna;ana@acme.example");
  assert.equal(result.imported, 1);
  assert.equal(result.failed[0].line, 3);
  assert.equal((await api.contacts()).length, 4);
});

test("sair encerra a sessão e avisa o app", async (t) => {
  await start(t);
  let expired = 0;
  onSessionExpired(() => { expired++; });
  assert.equal((await api.me()).email, "teste@crm.example");
  await api.logout();
  await assert.rejects(api.contacts(), /401/);
  assert.equal(expired, 1);
});

test("editar contato: troca dados e remove a empresa", async (t) => {
  await start(t);

  const edited = await api.updateContact(1, { name: "Ana Teste", phone: null, company_id: null });
  assert.equal(edited.name, "Ana Teste");
  assert.equal(edited.phone, null);
  assert.equal(edited.company_id, null);
  assert.equal(edited.email, "ana@acme.example"); // campo não enviado continua igual
  await assert.rejects(api.updateContact(1, { email: "invalido" }), /400/);
});
