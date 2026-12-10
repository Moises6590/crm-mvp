import { useEffect, useState } from "react";
import { api, type Company } from "./api";

const EMPTY = { name: "", industry: "", website: "" };

export function Companies() {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [form, setForm] = useState(EMPTY);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [creating, setCreating] = useState(false);
  const formOpen = creating || editingId !== null;
  const [error, setError] = useState("");

  const load = () => api.companies().then(setCompanies).catch(() => setError("Não foi possível carregar as empresas."));
  useEffect(() => { load(); }, []);

  function reset() {
    setForm(EMPTY);
    setEditingId(null);
    setCreating(false);
    setError("");
  }

  function edit(c: Company) {
    setForm({ name: c.name, industry: c.industry ?? "", website: c.website ?? "" });
    setEditingId(c.id);
    setError("");
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const name = form.name.trim();
    if (!name) return setError("O nome é obrigatório.");
    const data = { name, industry: form.industry.trim() || null, website: form.website.trim() || null };
    try {
      if (editingId === null) await api.createCompany(data);
      else await api.updateCompany(editingId, data);
      reset();
      await load();
    } catch { setError("Não foi possível salvar a empresa."); }
  }

  async function remove(id: number) {
    try {
      await api.deleteCompany(id);
      if (id === editingId) reset();
      await load();
    } catch { setError("Não foi possível excluir a empresa."); }
  }

  return (
    <section>
      <div className="page-head">
        <div>
          <h1>Empresas</h1>
          <p>{companies.length} cadastradas</p>
        </div>
        {!formOpen && <button type="button" onClick={() => setCreating(true)}>Nova empresa</button>}
      </div>
      {formOpen && (
      <form className="row panel" onSubmit={save}>
        <input placeholder="Nome da empresa" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <input placeholder="Setor" value={form.industry} onChange={(e) => setForm({ ...form, industry: e.target.value })} />
        <input placeholder="Site" value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} />
        <button type="submit">{editingId === null ? "Adicionar" : "Salvar"}</button>
        <button type="button" className="ghost" onClick={reset}>Cancelar</button>
      </form>
      )}
      {error && <p className="err">{error}</p>}
      <div className="table-wrap">
      <table>
        <thead><tr><th>Nome</th><th>Setor</th><th>Site</th><th /></tr></thead>
        <tbody>
          {companies.map((c) => (
            <tr key={c.id}>
              <td>{c.name}</td><td>{c.industry ?? "—"}</td><td>{c.website ?? "—"}</td>
              <td>
                <button type="button" className="ghost edit" onClick={() => edit(c)}>Editar</button>
                <button type="button" className="ghost" onClick={() => remove(c.id)}>Excluir</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {companies.length === 0 && <p className="empty">Nenhuma empresa cadastrada.</p>}
      </div>
    </section>
  );
}
