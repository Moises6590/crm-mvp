import { useEffect, useState } from "react";
import { api, onSessionExpired } from "./api";
import { Login } from "./Login";
import { Companies } from "./Companies";
import { Contacts } from "./Contacts";
import { Pipeline } from "./Pipeline";

export function App() {
  const [tab, setTab] = useState<"pipeline" | "contacts" | "companies">("pipeline");
  const [logged, setLogged] = useState<boolean | null>(null);

  useEffect(() => {
    onSessionExpired(() => setLogged(false));
    api.me().then(() => setLogged(true), () => setLogged(false));
  }, []);

  if (logged === null) return null;
  if (!logged) return <Login onLogin={() => setLogged(true)} />;

  return (
    <div className="app">
      <header>
        <h1>CRM MVP</h1>
        <nav>
          <button className={tab === "pipeline" ? "on" : ""} onClick={() => setTab("pipeline")}>Funil</button>
          <button className={tab === "contacts" ? "on" : ""} onClick={() => setTab("contacts")}>Contatos</button>
          <button className={tab === "companies" ? "on" : ""} onClick={() => setTab("companies")}>Empresas</button>
        </nav>
        <button type="button" className="logout" onClick={() => api.logout().then(() => setLogged(false))}>Sair</button>
      </header>
      <main>{tab === "pipeline" ? <Pipeline /> : tab === "contacts" ? <Contacts /> : <Companies />}</main>
    </div>
  );
}
