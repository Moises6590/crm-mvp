import { useEffect, useState } from "react";
import { api, STAGES, STAGE_LABEL, type Deal, type Stage } from "./api";
import { DealDetail } from "./DealDetail";
import { DEAL_MIME, isDealDrag, planMove } from "./dragDrop";
import { dealTotals } from "./dealTotals";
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

  const totals = dealTotals(deals);

  return (
    <section className="pipeline">
      <header className="page-head">
        <div>
          <h1>Funil de vendas</h1>
          <p>Acompanhe os negócios por etapa.</p>
        </div>
        <form className="new-deal" onSubmit={async (e) => { e.preventDefault(); if (!title) return; await api.createDeal({ title, value: 0 }); setTitle(""); load(); }}>
          <input aria-label="Título do novo negócio" placeholder="Título do novo negócio" value={title} onChange={(e) => setTitle(e.target.value)} />
          <button type="submit">Criar negócio</button>
        </form>
      </header>
      {alert}
      <dl className="stats">
        <div className="panel"><dt>Valor em aberto</dt><dd>{brl(totals.open)}</dd></div>
        <div className="panel"><dt>Valor ganho</dt><dd>{brl(totals.won)}</dd></div>
        <div className="panel"><dt>Total de negócios</dt><dd>{totals.count}</dd></div>
      </dl>
      <div className="board">
        {STAGES.map((s) => {
          const col = deals.filter((d) => d.stage === s);
          return (
            <div key={s} className={`col stage-${s}${overStage === s ? " over" : ""}`}
              onDragOver={(e) => dragOver(e, s)}
              onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOverStage(null); }}
              onDrop={(e) => drop(e, s)}>
              <div className="col-head">
                <h2>{STAGE_LABEL[s]} <small>{col.length} {col.length === 1 ? "negócio" : "negócios"}</small></h2>
                <p>{brl(col.reduce((a, d) => a + d.value, 0))}</p>
              </div>
              {col.length === 0 && <p className="col-empty">Nenhum negócio</p>}
              {col.map((d) => (
                <div key={d.id} className="card" draggable
                  onDragStart={(e) => { e.dataTransfer.setData(DEAL_MIME, String(d.id)); e.dataTransfer.effectAllowed = "move"; setDragId(d.id); }}
                  onDragEnd={endDrag}>
                  <button type="button" className="link" onClick={() => setOpenId(d.id)}>{d.title}</button>
                  <span>{brl(d.value)}</span>
                  <select aria-label={`Etapa de ${d.title}`} value={d.stage} onChange={(e) => move(d.id, e.target.value as Stage)}>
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
