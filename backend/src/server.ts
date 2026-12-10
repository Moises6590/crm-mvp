import { randomBytes } from "node:crypto";
import { existsSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { buildApp } from "./app.js";
import { createUser } from "./auth.js";
import { openDb } from "./db.js";
import { seed } from "./seed.js";

// Local demo login. The password is generated on first run and never committed.
const envFile = fileURLToPath(new URL("../.env", import.meta.url));
if (!existsSync(envFile) && !process.env.DEMO_PASSWORD) {
  writeFileSync(envFile, `DEMO_EMAIL=demo@crm.example\nDEMO_PASSWORD=${randomBytes(12).toString("base64url")}\n`);
  console.log(`Login de demonstração criado em ${envFile}`);
}
if (existsSync(envFile)) process.loadEnvFile(envFile);

const db = openDb();
seed(db);
const { DEMO_EMAIL = "demo@crm.example", DEMO_PASSWORD } = process.env;
if (DEMO_PASSWORD) await createUser(db, DEMO_EMAIL, DEMO_PASSWORD);
else console.warn("Sem DEMO_PASSWORD: nenhum usuário de demonstração foi criado.");

const port = Number(process.env.PORT ?? 3001);
await buildApp(db).listen({ port, host: "127.0.0.1" });
console.log(`API em http://localhost:${port}`);
