import { openDb } from "./db.js";
import { buildApp } from "./app.js";
import { seed } from "./seed.js";

const db = openDb();
seed(db);
const port = Number(process.env.PORT ?? 3001);
await buildApp(db).listen({ port, host: "0.0.0.0" });
console.log(`API em http://localhost:${port}`);
