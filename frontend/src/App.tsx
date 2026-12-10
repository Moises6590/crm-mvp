import { useEffect, useState } from "react";
import { api, onSessionExpired } from "./api";
import { Login } from "./Login";
import { Companies } from "./Companies";
import { Contacts } from "./Contacts";
import { Pipeline } from "./Pipeline";

export function App() {
  const [tab, setTab] = useState<"pipeline" | "contacts" | "companies">("pipeline");
  const [logged, setLogged] = useState<boolean | null>(null);
  const [email, setEmail] = useState("");

  useEffect(() => {
    onSessionExpired(() => setLogged(false));
    api.me().then((me) => { setEmail(me.email); setLogged(true); }, () => setLogged(false));
  }, []);

  if (logged === null) return null;
  if (!logged) return <Login onLogin={() => { setLogged(true); api.me().then((me) => setEmail(me.email)); }} />;

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">CRM MVP</div>
        <nav>
          <button className={tab === "pipeline" ? "on" : ""} onClick={() => setTab("pipeline")}>Funil</button>
          <button className={tab === "contacts" ? "on" : ""} onClick={() => setTab("contacts")}>Contatos</button>
          <button className={tab === "companies" ? "on" : ""} onClick={() => setTab("companies")}>Empresas</button>
        </nav>
        <div className="account">
          <span title={email}>{email}</span>
          <button type="button" onClick={() => api.logout().then(() => setLogged(false))}>Sair</button>
        </div>
      </aside>
      <main>{tab === "pipeline" ? <Pipeline /> : tab === "contacts" ? <Contacts /> : <Companies />}</main>
    </div>
  );
}
