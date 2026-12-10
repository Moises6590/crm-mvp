import { useState } from "react";
import { Companies } from "./Companies";
import { Contacts } from "./Contacts";
import { Pipeline } from "./Pipeline";

export function App() {
  const [tab, setTab] = useState<"pipeline" | "contacts" | "companies">("pipeline");
  return (
    <div className="app">
      <header>
        <h1>CRM MVP</h1>
        <nav>
          <button className={tab === "pipeline" ? "on" : ""} onClick={() => setTab("pipeline")}>Funil</button>
          <button className={tab === "contacts" ? "on" : ""} onClick={() => setTab("contacts")}>Contatos</button>
          <button className={tab === "companies" ? "on" : ""} onClick={() => setTab("companies")}>Empresas</button>
        </nav>
      </header>
      <main>{tab === "pipeline" ? <Pipeline /> : tab === "contacts" ? <Contacts /> : <Companies />}</main>
    </div>
  );
}
