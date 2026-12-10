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
  // Percorre todas as rotas registradas: uma rota nova sem proteção quebra o teste.
  const routes: { method: string; url: string }[] = [];
  const spied = buildApp(openDb(":memory:"), (r) => { for (const method of [r.method].flat()) routes.push({ method, url: r.url }); });
  await spied.ready();
  const open = new Set(["/health", "/login", "/logout"]);
  const guarded = routes.filter((r) => !open.has(r.url));
  assert.ok(guarded.length >= 19, `só ${guarded.length} rotas`);
  for (const { method, url } of guarded) {
    const res = await spied.inject({ method: method as "GET", url: url.replace(":id", "1") });
    assert.equal(res.statusCode, 401, `${method} ${url}`);
  }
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

test("trocar a senha invalida a antiga e as sessões abertas", async () => {
  const { db, app, password, login } = await setup();
  const headers = { cookie: cookieOf(await login()) };
  await createUser(db, email, password); // mesma senha: a sessão continua
  assert.equal((await app.inject({ url: "/me", headers })).statusCode, 200);
  await createUser(db, email, "outra-senha-de-teste");
  assert.equal((await app.inject({ url: "/me", headers })).statusCode, 401);
  assert.equal((await login()).statusCode, 401);
  assert.equal((await login("outra-senha-de-teste")).statusCode, 200);
});

test("o bloqueio dura 15 minutos a partir da quinta falha", async (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: 0 });
  const { login } = await setup();
  for (let i = 0; i < 4; i++) await login("errada");
  t.mock.timers.setTime(14 * 60 * 1000);
  await login("errada");
  t.mock.timers.setTime(28 * 60 * 1000);
  assert.equal((await login()).statusCode, 429);
  t.mock.timers.setTime(30 * 60 * 1000);
  assert.equal((await login()).statusCode, 200);
});

test("erro do banco não vaza detalhes", async () => {
  const { app, login } = await setup();
  const headers = { cookie: cookieOf(await login()) };
  const res = await app.inject({ method: "POST", url: "/contacts", headers, payload: { name: "Davi", company_id: 999 } });
  assert.equal(res.statusCode, 400);
  assert.doesNotMatch(res.body, /SQLITE|FOREIGN/i);
});
