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
