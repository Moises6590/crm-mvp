import type { FastifyInstance } from "fastify";
import { z } from "zod";
import type { Db } from "./db.js";

export const MAX_CSV_CHARS = 256 * 1024;
export const MAX_CSV_ROWS = 1000;

const body = z.object({ csv: z.string().min(1).max(MAX_CSV_CHARS) });

const line = z.object({
  name: z.string().min(1, "nome é obrigatório").max(200, "nome longo demais"),
  email: z.union([z.literal(""), z.string().max(200, "e-mail longo demais").email("e-mail inválido")]),
  phone: z.string().max(50, "telefone longo demais"),
  company: z.string().max(200, "nome de empresa longo demais"),
});

type Field = keyof typeof line.shape;
const HEADERS: Record<string, Field> = {
  nome: "name", "e-mail": "email", email: "email", telefone: "phone", empresa: "company",
};

type CsvRecord = { line: number; fields: string[]; malformed: boolean };

// The header never has quoted separators, so the first one found in it decides.
const delimiterOf = (text: string) => /[,;]/.exec(text.split(/[\r\n]/, 1)[0])?.[0] ?? ",";

// RFC 4180 with "," or ";". `line` is where the record starts in the file.
function parseCsv(text: string, delimiter: string) {
  const records: CsvRecord[] = [];
  let fields: string[] = [];
  let value = "";
  let quoted = false; // inside quotes
  let closed = false; // the current field was quoted and has ended
  let malformed = false;
  let current = 1;
  let start = 1;
  const endField = () => { fields.push(value.trim()); value = ""; closed = false; };
  const endRecord = () => {
    endField();
    if (malformed || fields.some((f) => f !== "")) records.push({ line: start, fields, malformed });
    fields = [];
    malformed = false;
  };

  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    const newline = c === "\n" || (c === "\r" && text[i + 1] !== "\n");
    if (newline) current++;
    if (quoted) {
      if (c !== '"') value += c;
      else if (text[i + 1] === '"') { value += '"'; i++; }
      else { quoted = false; closed = true; }
    } else if (c === delimiter) endField();
    else if (newline) { endRecord(); start = current; }
    else if (c === "\r") continue; // first half of "\r\n"
    else if (c === '"' && !closed && value.trim() === "") { quoted = true; value = ""; }
    else {
      if (closed && c.trim() !== "") malformed = true;
      value += c;
    }
  }
  if (quoted) return { records, unterminated: start };
  endRecord();
  return { records, unterminated: undefined };
}

const key = (s: string) => s.normalize("NFC").toLowerCase();

export function registerImport(app: FastifyInstance, db: Db) {
  app.post("/contacts/import", async (req, reply) => {
    const p = body.safeParse(req.body);
    if (!p.success) return reply.code(400).send({ error: p.error.flatten() });
    const reject = (error: string) => reply.code(400).send({ error });

    const text = p.data.csv.replace(/^﻿/, "");
    const { records, unterminated } = parseCsv(text, delimiterOf(text));
    if (unterminated) return reject(`aspas sem fechamento a partir da linha ${unterminated}`);
    const [header, ...rows] = records;
    if (!header) return reject("arquivo vazio");
    const columns = header.fields.map((h) => (Object.hasOwn(HEADERS, key(h)) ? HEADERS[key(h)] : undefined));
    if (header.malformed || columns.includes(undefined) || new Set(columns).size !== columns.length || !columns.includes("name")) {
      return reject("cabeçalho inválido: use as colunas nome (obrigatória), e-mail, telefone e empresa");
    }
    if (!rows.length) return reject("o arquivo não tem contatos");
    if (rows.length > MAX_CSV_ROWS) return reject(`o arquivo passa do limite de ${MAX_CSV_ROWS} linhas`);

    const companies = new Map<string, number[]>();
    for (const c of db.prepare("SELECT id, name FROM companies").all() as { id: number; name: string }[]) {
      const k = key(c.name.trim());
      companies.set(k, [...(companies.get(k) ?? []), c.id]);
    }
    const emails = new Set(
      (db.prepare("SELECT email FROM contacts WHERE email IS NOT NULL").all() as { email: string }[]).map((c) => key(c.email)),
    );
    const insert = db.prepare("INSERT INTO contacts (name, email, phone, company_id) VALUES (?,?,?,?)");

    let imported = 0;
    const failed: { line: number; name: string; reason: string }[] = [];
    // One transaction: an unexpected database error leaves nothing half imported.
    db.exec("BEGIN");
    try {
      for (const row of rows) {
        const data = { name: "", email: "", phone: "", company: "" };
        columns.forEach((column, i) => { data[column!] = row.fields[i] ?? ""; });
        const fail = (reason: string) => failed.push({ line: row.line, name: data.name.slice(0, 200), reason });

        if (row.malformed) { fail("aspas fora do lugar"); continue; }
        if (row.fields.slice(columns.length).some((f) => f !== "")) { fail("mais campos que o cabeçalho"); continue; }
        const parsed = line.safeParse(data);
        if (!parsed.success) { fail(parsed.error.issues.map((i) => i.message).join("; ")); continue; }

        const { name, email, phone, company } = parsed.data;
        if (email && emails.has(key(email))) { fail("já existe um contato com este e-mail"); continue; }
        const matches = company ? companies.get(key(company)) ?? [] : [];
        if (company && !matches.length) { fail("empresa não encontrada"); continue; }
        if (matches.length > 1) { fail("há mais de uma empresa com este nome"); continue; }

        insert.run(name, email || null, phone || null, matches[0] ?? null);
        if (email) emails.add(key(email));
        imported++;
      }
      db.exec("COMMIT");
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
    return { imported, failed };
  });
}
