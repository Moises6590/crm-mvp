import { useEffect, useState } from "react";
import { api, ACTIVITY_LABEL, ACTIVITY_TYPES, STAGES, STAGE_LABEL, type Activity, type ActivityType, type Deal, type Stage } from "./api";
import { brl } from "./format";

// SQLite's CURRENT_TIMESTAMP is UTC without a zone marker.
const when = (s: string) => new Date(s.replace(" ", "T") + "Z").toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });

type Props = { deal: Deal; onBack: () => void; onMove: (stage: Stage) => void };

export function DealDetail({ deal, onBack, onMove }: Props) {
  const [activities, setActivities] = useState<Activity[] | null>(null);
  const [contact, setContact] = useState("—");
  const [type, setType] = useState<ActivityType>("call");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const load = () => api.activities(deal.id).then(setActivities).catch(() => setError("Não foi possível carregar as atividades."));

  useEffect(() => {
    load();
    api.contacts()
      .then((list) => setContact(list.find((c) => c.id === deal.contact_id)?.name ?? "—"))
      .catch(() => setError("Não foi possível carregar o contato."));
  }, [deal.id]);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    if (!note.trim()) return setError("Escreva uma anotação.");
    setError("");
    setSaving(true);
    try {
      await api.createActivity(deal.id, { type, note: note.trim() });
      setNote("");
      await load();
    } catch {
      setError("Não foi possível registrar a atividade.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="detail">
      <button type="button" className="back" onClick={onBack}>← Voltar ao funil</button>
      <header className="page-head">
        <h1>{deal.title}</h1>
        <span className={`stage-badge stage-${deal.stage}`}>{STAGE_LABEL[deal.stage]}</span>
      </header>
      <dl className="meta panel">
        <div><dt>Valor</dt><dd>{brl(deal.value)}</dd></div>
        <div><dt>Contato</dt><dd>{contact}</dd></div>
        <div>
          <dt>Etapa</dt>
          <dd>
            <select aria-label="Etapa" value={deal.stage} onChange={(e) => onMove(e.target.value as Stage)}>
              {STAGES.map((s) => <option key={s} value={s}>{STAGE_LABEL[s]}</option>)}
            </select>
          </dd>
        </div>
      </dl>

      <div className="panel">
        <h2>Atividades</h2>
        <form className="row" onSubmit={add}>
          <select aria-label="Tipo de atividade" value={type} onChange={(e) => setType(e.target.value as ActivityType)}>
            {ACTIVITY_TYPES.map((t) => <option key={t} value={t}>{ACTIVITY_LABEL[t]}</option>)}
          </select>
          <textarea aria-label="Anotação" placeholder="O que aconteceu?" rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
          <button type="submit" disabled={saving}>Registrar</button>
        </form>
        {error && <p className="err" role="alert">{error}</p>}

        {activities?.length === 0 && <p className="no-activity">Nenhuma atividade registrada.</p>}
        {!!activities?.length && (
          <ol className="timeline">
            {activities.map((a) => (
              <li key={a.id}>
                <strong>{ACTIVITY_LABEL[a.type]}</strong><small>{when(a.created_at)}</small>
                <p>{a.note}</p>
              </li>
            ))}
          </ol>
        )}
      </div>
    </section>
  );
}
