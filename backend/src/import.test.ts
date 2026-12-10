import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { buildApp } from "./app.js";
import { createUser } from "./auth.js";
import { openDb } from "./db.js";
import { MAX_CSV_CHARS, MAX_CSV_ROWS } from "./import.js";
import { seed } from "./seed.js";

async function setup() {
  const db = openDb(":memory:");
  seed(db);
  const app = buildApp(db);
  const password = randomUUID();
  await createUser(db, "teste@crm.example", password);
  const login = await app.inject({ method: "POST", url: "/login", payload: { email: "teste@crm.example", password } });
  const headers = { cookie: String(login.headers["set-cookie"]).split(";")[0] };
  const send = (payload: object) => app.inject({ method: "POST", url: "/contacts/import", headers, payload });
  const contacts = async () => (await app.inject({ url: "/contacts", headers })).json() as any[];
  return { db, app, send, contacts, run: (csv: string) => send({ csv }) };
}

test("importação exige login", async () => {
  const { app } = await setup();
  const res = await app.inject({ method: "POST", url: "/contacts/import", payload: { csv: "nome\nDavi" } });
  assert.equal(res.statusCode, 401);
});

test("importa com vírgula e vincula a empresa pelo nome", async () => {
  const { run, contacts } = await setup();
  const res = await run("nome,e-mail,telefone,empresa\nDavi Rocha,davi@davi.example,+55 11 90000-0000,acme logística\nEva,,,\n");
  assert.deepEqual(res.json(), { imported: 2, failed: [] });
  const list = await contacts();
  const davi = list.find((c) => c.name === "Davi Rocha");
  assert.equal(davi.company_id, 1);
  assert.equal(davi.phone, "+55 11 90000-0000");
  const eva = list.find((c) => c.name === "Eva");
  assert.deepEqual([eva.email, eva.phone, eva.company_id], [null, null, null]);
});

test("aceita BOM, ponto e vírgula, aspas e quebras do Windows", async () => {
  const { run, contacts } = await setup();
  const res = await run('﻿"Nome";"Email";"Telefone"\r\n"Rocha; Davi ""DR""";davi@davi.example;"1,2"\r\n;;\r\n"Duas\r\nlinhas";x\r\n');
  assert.equal(res.json().imported, 1);
  assert.deepEqual(res.json().failed, [{ line: 4, name: "Duas\r\nlinhas", reason: "e-mail inválido" }]);
  const davi = (await contacts()).find((c) => c.email === "davi@davi.example");
  assert.equal(davi.name, 'Rocha; Davi "DR"');
  assert.equal(davi.phone, "1,2");
});

test("informa cada linha que falhou e não duplica e-mail", async () => {
  const { run, contacts } = await setup();
  const res = await run([
    "nome,email,empresa",
    ",sem@nome.example,",
    "Ana Repetida,ANA@acme.example,",
    "Davi,davi@davi.example,",
    "Davi de novo,Davi@Davi.example,",
    "Eva,eva@eva.example,Empresa Inexistente",
    '"Fábio"x,fabio@fabio.example,',
    "Gil,gil@gil.example,,sobra",
  ].join("\n"));
  assert.equal(res.json().imported, 1);
  assert.deepEqual(res.json().failed.map((f: any) => [f.line, f.reason]), [
    [2, "nome é obrigatório"],
    [3, "já existe um contato com este e-mail"],
    [5, "já existe um contato com este e-mail"],
    [6, "empresa não encontrada"],
    [7, "aspas fora do lugar"],
    [8, "mais campos que o cabeçalho"],
  ]);
  assert.equal((await contacts()).length, 4);
});

test("empresa com nome repetido não é escolhida ao acaso", async () => {
  const { db, run } = await setup();
  db.prepare("INSERT INTO companies (name) VALUES (?)").run("Nuvem Tech");
  const res = await run("nome,empresa\nDavi,Nuvem Tech");
  assert.equal(res.json().failed[0].reason, "há mais de uma empresa com este nome");
});

test("recusa arquivo inválido ou grande demais sem importar nada", async () => {
  const { send, contacts } = await setup();
  const rows = "Davi\n".repeat(MAX_CSV_ROWS + 1);
  for (const payload of [
    {}, { csv: 1 }, { csv: "" }, { csv: "\n\n" }, { csv: "nome" },
    { csv: "email\ndavi@davi.example" }, { csv: "nome,constructor\nDavi,x" }, { csv: "nome,nome\nDavi,Eva" },
    { csv: 'nome\nDavi\n"Eva' }, { csv: `nome\n${rows}` }, { csv: `nome\n${"a".repeat(MAX_CSV_CHARS)}` },
  ]) {
    assert.equal((await send(payload)).statusCode, 400, JSON.stringify(payload).slice(0, 60));
  }
  assert.equal((await send({ csv: "a".repeat(2 * 1024 * 1024) })).statusCode, 413);
  assert.equal((await contacts()).length, 3);
  assert.equal((await send({ csv: `nome\n${"Davi\n".repeat(MAX_CSV_ROWS)}` })).json().imported, MAX_CSV_ROWS);
});

test("erro do banco na importação não vaza detalhes nem deixa metade importada", async (t) => {
  const { db, run, contacts } = await setup();
  t.mock.method(console, "error", () => {});
  db.exec("CREATE TRIGGER falha BEFORE INSERT ON contacts WHEN NEW.name = 'Eva' BEGIN SELECT RAISE(ABORT, 'segredo interno'); END");
  const res = await run("nome\nDavi\nEva");
  assert.equal(res.statusCode, 500);
  assert.deepEqual(res.json(), { error: "internal error" });
  assert.equal((await contacts()).length, 3);
});
