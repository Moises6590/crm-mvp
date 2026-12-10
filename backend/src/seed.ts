import type { Db } from "./db.js";

export function seed(db: Db) {
  const n = (db.prepare("SELECT COUNT(*) AS n FROM companies").get() as { n: number }).n;
  if (n > 0) return;
  const co = db.prepare("INSERT INTO companies (name, industry, website) VALUES (?,?,?)");
  const ct = db.prepare("INSERT INTO contacts (name, email, phone, company_id) VALUES (?,?,?,?)");
  const dl = db.prepare("INSERT INTO deals (title, value, stage, contact_id) VALUES (?,?,?,?)");
  const c1 = Number(co.run("Acme Logística", "Logística", "https://acme.example").lastInsertRowid);
  const c2 = Number(co.run("Nuvem Tech", "Software", "https://nuvem.example").lastInsertRowid);
  const c3 = Number(co.run("Padaria Bom Pão", "Varejo", null).lastInsertRowid);
  const p1 = Number(ct.run("Ana Souza", "ana@acme.example", "+55 11 91111-1111", c1).lastInsertRowid);
  const p2 = Number(ct.run("Bruno Lima", "bruno@nuvem.example", "+55 21 92222-2222", c2).lastInsertRowid);
  const p3 = Number(ct.run("Carla Dias", "carla@bompao.example", null, c3).lastInsertRowid);
  dl.run("Contrato anual de frete", 48000, "proposal", p1);
  dl.run("Licenças da plataforma", 120000, "qualified", p2);
  dl.run("Sistema de pedidos", 9000, "lead", p3);
  dl.run("Renovação 2026", 30000, "won", p1);
}
