import Fastify, { type FastifyError, type FastifyInstance, type RouteOptions } from "fastify";
import { z } from "zod";
import { registerAuth } from "./auth.js";
import type { Db } from "./db.js";
import { registerImport } from "./import.js";

export const STAGES = ["lead", "qualified", "proposal", "won", "lost"] as const;

const company = z.object({ name: z.string().min(1), industry: z.string().nullish(), website: z.string().nullish() });
const contact = z.object({
  name: z.string().min(1), email: z.string().email().nullish(),
  phone: z.string().nullish(), company_id: z.number().int().nullish(),
});
const deal = z.object({
  title: z.string().min(1), value: z.number().min(0).default(0),
  stage: z.enum(STAGES).default("lead"), contact_id: z.number().int().nullish(),
});
const activity = z.object({ type: z.enum(["call", "email", "meeting", "note"]), note: z.string().min(1) });

type Row = Record<string, any>;

// Generic CRUD for a table; `schema` validates body, `cols` are writable columns.
function crud(app: FastifyInstance, db: Db, path: string, table: string, schema: z.ZodObject<any>, cols: string[]) {
  app.get(path, async () => db.prepare(`SELECT * FROM ${table} ORDER BY id DESC`).all());
  app.get(`${path}/:id`, async (req, reply) => {
    const row = db.prepare(`SELECT * FROM ${table} WHERE id = ?`).get(Number((req.params as Row).id));
    return row ?? reply.code(404).send({ error: "not found" });
  });
  app.post(path, async (req, reply) => {
    const p = schema.safeParse(req.body);
    if (!p.success) return reply.code(400).send({ error: p.error.flatten() });
    const vals = cols.map((c) => (p.data as Row)[c] ?? null);
    const r = db.prepare(`INSERT INTO ${table} (${cols.join(",")}) VALUES (${cols.map(() => "?").join(",")})`).run(...vals);
    return reply.code(201).send(db.prepare(`SELECT * FROM ${table} WHERE id = ?`).get(Number(r.lastInsertRowid)));
  });
  app.patch(`${path}/:id`, async (req, reply) => {
    const id = Number((req.params as Row).id);
    const p = schema.partial().safeParse(req.body);
    if (!p.success) return reply.code(400).send({ error: p.error.flatten() });
    // Only fields actually sent: since zod 4, partial() still fills in defaults.
    const keys = cols.filter((c) => c in (req.body as Row));
    if (keys.length) db.prepare(`UPDATE ${table} SET ${keys.map((k) => `${k}=?`).join(",")} WHERE id=?`).run(...keys.map((k) => (p.data as Row)[k] ?? null), id);
    const row = db.prepare(`SELECT * FROM ${table} WHERE id = ?`).get(id);
    return row ?? reply.code(404).send({ error: "not found" });
  });
  app.delete(`${path}/:id`, async (req, reply) => {
    db.prepare(`DELETE FROM ${table} WHERE id = ?`).run(Number((req.params as Row).id));
    return reply.code(204).send();
  });
}

export function buildApp(db: Db, onRoute?: (route: RouteOptions) => void) {
  const app = Fastify();
  if (onRoute) app.addHook("onRoute", onRoute);

  // Database errors stay in the server log; the client gets a generic message.
  app.setErrorHandler((error: FastifyError, _req, reply) => {
    if (error.message.includes("FOREIGN KEY")) return reply.code(400).send({ error: "invalid reference" });
    if (error.statusCode && error.statusCode < 500) return reply.code(error.statusCode).send({ error: error.message });
    console.error(error);
    return reply.code(500).send({ error: "internal error" });
  });
  registerAuth(app, db);

  app.get("/health", async () => ({ ok: true }));
  crud(app, db, "/companies", "companies", company, ["name", "industry", "website"]);
  crud(app, db, "/contacts", "contacts", contact, ["name", "email", "phone", "company_id"]);
  registerImport(app, db);
  crud(app, db, "/deals", "deals", deal, ["title", "value", "stage", "contact_id"]);

  app.get("/deals/:id/activities", async (req) =>
    db.prepare("SELECT * FROM activities WHERE deal_id = ? ORDER BY id DESC").all(Number((req.params as Row).id)));
  app.post("/deals/:id/activities", async (req, reply) => {
    const p = activity.safeParse(req.body);
    if (!p.success) return reply.code(400).send({ error: p.error.flatten() });
    const dealId = Number((req.params as Row).id);
    if (!db.prepare("SELECT 1 FROM deals WHERE id = ?").get(dealId)) return reply.code(404).send({ error: "deal not found" });
    const r = db.prepare("INSERT INTO activities (type, note, deal_id) VALUES (?,?,?)").run(p.data.type, p.data.note, dealId);
    return reply.code(201).send(db.prepare("SELECT * FROM activities WHERE id = ?").get(Number(r.lastInsertRowid)));
  });

  // Pipeline summary: count and total value per stage.
  app.get("/pipeline", async () =>
    STAGES.map((stage) => ({
      stage,
      ...(db.prepare("SELECT COUNT(*) AS count, COALESCE(SUM(value),0) AS total FROM deals WHERE stage = ?").get(stage) as Row),
    })));

  return app;
}
