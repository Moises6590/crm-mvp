import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import type { FastifyInstance, FastifyRequest } from "fastify";
import { z } from "zod";
import type { Db } from "./db.js";

const derive = promisify(scrypt) as (password: string, salt: Buffer, length: number) => Promise<Buffer>;

export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  return `${salt.toString("hex")}:${(await derive(password, salt, 64)).toString("hex")}`;
}

async function checkPassword(password: string, stored: string) {
  const [salt, hash] = stored.split(":");
  const expected = Buffer.from(hash, "hex");
  return timingSafeEqual(await derive(password, Buffer.from(salt, "hex"), expected.length), expected);
}

export async function createUser(db: Db, email: string, password: string) {
  const user = db.prepare("SELECT id, password_hash FROM users WHERE email = ?").get(email.toLowerCase()) as
    | { id: number; password_hash: string } | undefined;
  if (!user) {
    db.prepare("INSERT INTO users (email, password_hash) VALUES (?,?)").run(email.toLowerCase(), await hashPassword(password));
  } else if (!(await checkPassword(password, user.password_hash))) {
    // The password in .env changed: apply it and end the sessions opened with the old one.
    db.prepare("UPDATE users SET password_hash = ? WHERE id = ?").run(await hashPassword(password), user.id);
    db.prepare("DELETE FROM sessions WHERE user_id = ?").run(user.id);
  }
}

const SESSION_SECONDS = 8 * 60 * 60;
const MAX_FAILURES = 5;
const LOCK_MS = 15 * 60 * 1000;
const PUBLIC_ROUTES = new Set(["/health", "/login", "/logout"]);

// Only the token's hash is stored, so a leaked database does not leak live sessions.
const digest = (token: string) => createHash("sha256").update(token).digest("hex");
const tokenOf = (req: FastifyRequest) => /(?:^|;\s*)session=([a-f0-9]{64})(?:;|$)/.exec(req.headers.cookie ?? "")?.[1];
const cookie = (value: string, maxAge: number) => `session=${value}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAge}`;

const credentials = z.object({ email: z.string().email().max(200), password: z.string().min(1).max(200) });

export function registerAuth(app: FastifyInstance, db: Db) {
  const failures = new Map<string, { count: number; until: number }>();
  const dummy = hashPassword(randomBytes(16).toString("hex"));

  const userOf = (req: FastifyRequest) => {
    const token = tokenOf(req);
    if (!token) return undefined;
    return db.prepare(
      "SELECT users.id, users.email FROM sessions JOIN users ON users.id = sessions.user_id WHERE token_hash = ? AND expires_at > ?",
    ).get(digest(token), Date.now()) as { id: number; email: string } | undefined;
  };

  // Every route is private unless listed in PUBLIC_ROUTES.
  app.addHook("onRequest", async (req, reply) => {
    if (PUBLIC_ROUTES.has(req.routeOptions.url ?? "")) return;
    if (!userOf(req)) return reply.code(401).send({ error: "unauthorized" });
  });

  app.post("/login", async (req, reply) => {
    const p = credentials.safeParse(req.body);
    if (!p.success) return reply.code(400).send({ error: p.error.flatten() });

    const now = Date.now();
    let attempt = failures.get(req.ip);
    if (!attempt || attempt.until <= now) failures.set(req.ip, (attempt = { count: 0, until: now + LOCK_MS }));
    if (attempt.count >= MAX_FAILURES) return reply.code(429).send({ error: "too many attempts" });
    attempt.count++; // counted before the slow hash, so parallel requests cannot slip past
    if (attempt.count === MAX_FAILURES) attempt.until = now + LOCK_MS;

    const user = db.prepare("SELECT id, email, password_hash FROM users WHERE email = ?").get(p.data.email.toLowerCase()) as
      | { id: number; email: string; password_hash: string } | undefined;
    // Hash even for unknown e-mails, so timing does not reveal which ones exist.
    const ok = await checkPassword(p.data.password, user?.password_hash ?? (await dummy));
    if (!user || !ok) return reply.code(401).send({ error: "invalid credentials" });

    failures.delete(req.ip);
    db.prepare("DELETE FROM sessions WHERE expires_at <= ?").run(now);
    const token = randomBytes(32).toString("hex");
    db.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?,?,?)").run(digest(token), user.id, now + SESSION_SECONDS * 1000);
    return reply.header("Set-Cookie", cookie(token, SESSION_SECONDS)).send({ email: user.email });
  });

  app.post("/logout", async (req, reply) => {
    const token = tokenOf(req);
    if (token) db.prepare("DELETE FROM sessions WHERE token_hash = ?").run(digest(token));
    return reply.header("Set-Cookie", cookie("", 0)).code(204).send();
  });

  app.get("/me", async (req) => ({ email: userOf(req)!.email }));
}
