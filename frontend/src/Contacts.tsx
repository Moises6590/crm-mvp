import { useEffect, useRef, useState } from "react";
import { api, type Company, type Contact, type ImportResult } from "./api";

const MAX_FILE_BYTES = 256 * 1024;

// Excel em português costuma salvar CSV em Windows-1252; o resto vem em UTF-8.
async function readText(file: File) {
  const bytes = await file.arrayBuffer();
  try { return new TextDecoder("utf-8", { fatal: true }).decode(bytes); }
  catch { return new TextDecoder("windows-1252").decode(bytes); }
}

// A API recusa o arquivo inteiro com { error: "motivo" }; qualquer outra falha vira texto genérico.
function importError(e: unknown) {
  try {
    const { error } = JSON.parse((e as Error).message.replace(/^400 /, ""));
    if (typeof error === "string") return error;
  } catch { /* resposta que não é JSON */ }
  return "tente novamente";
}

export function Contacts() {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [q, setQ] = useState("");
  const [form, setForm] = useState({ name: "", email: "", phone: "", companyId: "" });
  const [error, setError] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [creating, setCreating] = useState(false);
  const formOpen = creating || editingId !== null;
  const fileInput = useRef<HTMLInputElement>(null);
  const [importing, setImporting] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [importFailure, setImportFailure] = useState("");

  const load = () => { api.contacts().then(setContacts); api.companies().then(setCompanies); };
  useEffect(load, []);

  const companyName = (id: number | null) => companies.find((c) => c.id === id)?.name ?? "—";
  const shown = contacts.filter((c) => `${c.name} ${c.email ?? ""}`.toLowerCase().includes(q.toLowerCase()));

  function reset() {
    setForm({ name: "", email: "", phone: "", companyId: "" });
    setEditingId(null);
    setCreating(false);
    setError("");
  }

  function edit(c: Contact) {
    setForm({ name: c.name, email: c.email ?? "", phone: c.phone ?? "", companyId: c.company_id === null ? "" : String(c.company_id) });
    setEditingId(c.id);
    setError("");
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    try {
      const data = { name: form.name, email: form.email || null, phone: form.phone || null, company_id: form.companyId ? Number(form.companyId) : null };
      if (editingId === null) await api.createContact(data);
      else await api.updateContact(editingId, data);
      reset();
      load();
    } catch { setError("Dados inválidos (nome obrigatório, e-mail válido)."); }
  }

  async function importFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = ""; // permite escolher o mesmo arquivo de novo
    if (!file) return;
    setResult(null);
    setImportFailure("");
    if (file.size > MAX_FILE_BYTES) { setImportFailure("o arquivo passa de 256 KB"); return; }
    setImporting(true);
    try {
      setResult(await api.importContacts(await readText(file)));
      load();
    } catch (err) { setImportFailure(importError(err)); }
    finally { setImporting(false); }
  }

  return (
    <section>
      <div className="page-head">
        <div>
          <h1>Contatos</h1>
          <p>{contacts.length} cadastrados</p>
        </div>
        {!formOpen && <button type="button" onClick={() => setCreating(true)}>Novo contato</button>}
      </div>
      {formOpen && (
      <form className="row panel" onSubmit={save}>
        <input placeholder="Nome" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <input placeholder="E-mail" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        <input placeholder="Telefone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
        <select aria-label="Empresa" value={form.companyId} onChange={(e) => setForm({ ...form, companyId: e.target.value })}>
          <option value="">Sem empresa</option>
          {companies.map((co) => <option key={co.id} value={co.id}>{co.name}</option>)}
        </select>
        <button type="submit">{editingId === null ? "Adicionar" : "Salvar"}</button>
        <button type="button" className="ghost" onClick={reset}>Cancelar</button>
      </form>
      )}
      {error && <p className="err">{error}</p>}
      <div className="import">
        <button type="button" disabled={importing} onClick={() => fileInput.current?.click()}>
          {importing ? "Importando…" : "Importar CSV"}
        </button>
        <input ref={fileInput} type="file" accept=".csv,text/csv" hidden onChange={importFile} />
        <small>Colunas: nome (obrigatória), e-mail, telefone, empresa.</small>
      </div>
      {importFailure && <p className="err" role="alert">Não foi possível importar: {importFailure}.</p>}
      {result && (
        <div role="status">
          <p>Contatos importados: {result.imported}. Linhas com falha: {result.failed.length}.</p>
          {result.failed.length > 0 && (
            <ul className="failures">
              {result.failed.map((f) => <li key={f.line}>Linha {f.line}{f.name && ` (${f.name})`}: {f.reason}</li>)}
            </ul>
          )}
        </div>
      )}
      <input className="search" placeholder="Buscar contato…" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="table-wrap">
      <table>
        <thead><tr><th>Nome</th><th>E-mail</th><th>Telefone</th><th>Empresa</th><th /></tr></thead>
        <tbody>
          {shown.map((c) => (
            <tr key={c.id}>
              <td>{c.name}</td><td>{c.email ?? "—"}</td><td>{c.phone ?? "—"}</td><td>{companyName(c.company_id)}</td>
              <td>
                <button type="button" className="ghost edit" onClick={() => edit(c)}>Editar</button>
                <button type="button" className="ghost" onClick={() => api.deleteContact(c.id).then(() => { if (c.id === editingId) reset(); load(); })}>Excluir</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {shown.length === 0 && <p className="empty">Nenhum contato encontrado.</p>}
      </div>
    </section>
  );
}
