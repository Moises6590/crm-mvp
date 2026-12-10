import { useEffect, useState } from "react";
import { api, type Company, type Contact } from "./api";

export function Contacts() {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [q, setQ] = useState("");
  const [form, setForm] = useState({ name: "", email: "", phone: "", companyId: "" });
  const [error, setError] = useState("");

  const load = () => { api.contacts().then(setContacts); api.companies().then(setCompanies); };
  useEffect(load, []);

  const companyName = (id: number | null) => companies.find((c) => c.id === id)?.name ?? "—";
  const shown = contacts.filter((c) => `${c.name} ${c.email ?? ""}`.toLowerCase().includes(q.toLowerCase()));

  async function add(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    try {
      await api.createContact({ name: form.name, email: form.email || null, phone: form.phone || null, company_id: form.companyId ? Number(form.companyId) : null });
      setForm({ name: "", email: "", phone: "", companyId: "" });
      load();
    } catch { setError("Dados inválidos (nome obrigatório, e-mail válido)."); }
  }

  return (
    <section>
      <form className="row" onSubmit={add}>
        <input placeholder="Nome" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <input placeholder="E-mail" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        <input placeholder="Telefone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
        <select aria-label="Empresa" value={form.companyId} onChange={(e) => setForm({ ...form, companyId: e.target.value })}>
          <option value="">Sem empresa</option>
          {companies.map((co) => <option key={co.id} value={co.id}>{co.name}</option>)}
        </select>
        <button type="submit">Adicionar</button>
      </form>
      {error && <p className="err">{error}</p>}
      <input className="search" placeholder="Buscar contato…" value={q} onChange={(e) => setQ(e.target.value)} />
      <table>
        <thead><tr><th>Nome</th><th>E-mail</th><th>Telefone</th><th>Empresa</th><th /></tr></thead>
        <tbody>
          {shown.map((c) => (
            <tr key={c.id}>
              <td>{c.name}</td><td>{c.email ?? "—"}</td><td>{c.phone ?? "—"}</td><td>{companyName(c.company_id)}</td>
              <td><button className="ghost" onClick={() => api.deleteContact(c.id).then(load)}>Excluir</button></td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
