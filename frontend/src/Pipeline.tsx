import { useEffect, useState } from "react";
import { api, STAGES, STAGE_LABEL, type Deal, type Stage } from "./api";
import { DealDetail } from "./DealDetail";
import { DEAL_MIME, isDealDrag, planMove } from "./dragDrop";
import { brl } from "./format";

export function Pipeline() {
  const [deals, setDeals] = useState<Deal[]>([]);
  const [title, setTitle] = useState("");
  const [openId, setOpenId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [dragId, setDragId] = useState<number | null>(null);
  const [overStage, setOverStage] = useState<Stage | null>(null);
  const load = () => api.deals().then(setDeals).catch(() => setError("Não foi possível carregar os negócios."));
  useEffect(() => { load(); }, []);

  async function move(id: number, stage: Stage) {
    setError("");
    try {
      await api.moveDeal(id, stage);
    } catch {
      setError("Não foi possível mover o negócio.");
    }
    await load();
  }

  function endDrag() {
    setDragId(null);
    setOverStage(null);
  }

  function dragOver(e: React.DragEvent, stage: Stage) {
    // Sem preventDefault o navegador recusa o soltar (não é cartão, ou é a própria coluna).
    if (!isDealDrag(e.dataTransfer.types) || deals.find((d) => d.id === dragId)?.stage === stage) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    setOverStage(stage);
  }

  function drop(e: React.DragEvent, stage: Stage) {
    if (!isDealDrag(e.dataTransfer.types)) return;
    e.preventDefault();
    const plan = planMove(deals, e.dataTransfer.types, e.dataTransfer.getData(DEAL_MIME), stage);
    endDrag();
    if (plan) move(plan.id, plan.stage);
  }

  const alert = error && <p className="err" role="alert">{error}</p>;
  const open = deals.find((d) => d.id === openId);
  if (open) return <>{alert}<DealDetail deal={open} onBack={() => setOpenId(null)} onMove={(stage) => move(open.id, stage)} /></>;

  return (
    <section>
      <form className="row" onSubmit={async (e) => { e.preventDefault(); if (!title) return; await api.createDeal({ title, value: 0 }); setTitle(""); load(); }}>
        <input placeholder="Novo negócio" value={title} onChange={(e) => setTitle(e.target.value)} />
        <button type="submit">Criar</button>
      </form>
      {alert}
      <div className="board">
        {STAGES.map((s) => {
          const col = deals.filter((d) => d.stage === s);
          return (
            <div key={s} className={overStage === s ? "col over" : "col"}
              onDragOver={(e) => dragOver(e, s)}
              onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOverStage(null); }}
              onDrop={(e) => drop(e, s)}>
              <h3>{STAGE_LABEL[s]} <small>{col.length} · {brl(col.reduce((a, d) => a + d.value, 0))}</small></h3>
              {col.map((d) => (
                <div key={d.id} className="card" draggable
                  onDragStart={(e) => { e.dataTransfer.setData(DEAL_MIME, String(d.id)); e.dataTransfer.effectAllowed = "move"; setDragId(d.id); }}
                  onDragEnd={endDrag}>
                  <button type="button" className="link" onClick={() => setOpenId(d.id)}>{d.title}</button>
                  <span>{brl(d.value)}</span>
                  <select value={d.stage} onChange={(e) => move(d.id, e.target.value as Stage)}>
                    {STAGES.map((x) => <option key={x} value={x}>{STAGE_LABEL[x]}</option>)}
                  </select>
                </div>
              ))}
            </div>
          );
        })}
      </div>
    </section>
  );
}
