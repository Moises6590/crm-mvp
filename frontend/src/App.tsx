import { useState } from "react";
import { Contacts } from "./Contacts";
import { Pipeline } from "./Pipeline";

export function App() {
  const [tab, setTab] = useState<"pipeline" | "contacts">("pipeline");
  return (
    <div className="app">
      <header>
        <h1>CRM MVP</h1>
        <nav>
          <button className={tab === "pipeline" ? "on" : ""} onClick={() => setTab("pipeline")}>Funil</button>
          <button className={tab === "contacts" ? "on" : ""} onClick={() => setTab("contacts")}>Contatos</button>
        </nav>
      </header>
      <main>{tab === "pipeline" ? <Pipeline /> : <Contacts />}</main>
    </div>
  );
}
