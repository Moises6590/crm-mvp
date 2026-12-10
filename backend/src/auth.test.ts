import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { buildApp } from "./app.js";
import { createUser } from "./auth.js";
import { openDb } from "./db.js";

const email = "teste@crm.example";

async function setup() {
  const db = openDb(":memory:");
  const app = buildApp(db);
  const password = randomUUID();
  await createUser(db, email, password);
  const login = (p: string = password, e = email) => app.inject({ method: "POST", url: "/login", payload: { email: e, password: p } });
  return { db, app, password, login };
}
const cookieOf = (res: { headers: Record<string, unknown> }) => String(res.headers["set-cookie"]).split(";")[0];

test("rotas exigem login", async () => {
  const { app } = await setup();
  for (const url of ["/me", "/contacts", "/contacts/1", "/companies", "/deals", "/deals/1/activities", "/pipeline"]) {
    assert.equal((await app.inject({ url })).statusCode, 401, url);
  }
  assert.equal((await app.inject({ method: "POST", url: "/contacts", payload: { name: "X" } })).statusCode, 401);
  assert.equal((await app.inject({ method: "DELETE", url: "/deals/1" })).statusCode, 401);
  assert.equal((await app.inject({ url: "/health" })).statusCode, 200);
  const forged = await app.inject({ url: "/contacts", headers: { cookie: "session=" + "0".repeat(64) } });
  assert.equal(forged.statusCode, 401);
});

test("login recusa dados errados e não guarda a senha em texto", async () => {
  const { db, password, login } = await setup();
  assert.equal((await login("errada")).statusCode, 401);
  assert.equal((await login(password, "outro@crm.example")).statusCode, 401);
  const row = db.prepare("SELECT password_hash FROM users").get() as { password_hash: string };
  assert.ok(!row.password_hash.includes(password));
});

test("entra, acessa e sai", async () => {
  const { app, login } = await setup();
  const res = await login();
  assert.equal(res.statusCode, 200);
  assert.match(String(res.headers["set-cookie"]), /HttpOnly; SameSite=Strict/);
  const headers = { cookie: cookieOf(res) };
  assert.equal((await app.inject({ url: "/me", headers })).json().email, email);
  assert.equal((await app.inject({ method: "POST", url: "/logout", headers })).statusCode, 204);
  assert.equal((await app.inject({ url: "/me", headers })).statusCode, 401);
});

test("sessão vencida não vale", async () => {
  const { db, app, login } = await setup();
  const headers = { cookie: cookieOf(await login()) };
  db.prepare("UPDATE sessions SET expires_at = 0").run();
  assert.equal((await app.inject({ url: "/me", headers })).statusCode, 401);
});

test("bloqueia depois de 5 tentativas erradas", async () => {
  const { login } = await setup();
  for (let i = 0; i < 5; i++) assert.equal((await login("errada")).statusCode, 401);
  assert.equal((await login()).statusCode, 429);
});
