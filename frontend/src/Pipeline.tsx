import { useEffect, useState } from "react";
import { api, STAGES, STAGE_LABEL, type Deal, type Stage } from "./api";

const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export function Pipeline() {
  const [deals, setDeals] = useState<Deal[]>([]);
  const [title, setTitle] = useState("");
  const load = () => api.deals().then(setDeals);
  useEffect(() => { load(); }, []);

  async function move(id: number, stage: Stage) {
    await api.moveDeal(id, stage);
    load();
  }

  return (
    <section>
      <form className="row" onSubmit={async (e) => { e.preventDefault(); if (!title) return; await api.createDeal({ title, value: 0 }); setTitle(""); load(); }}>
        <input placeholder="Novo negócio" value={title} onChange={(e) => setTitle(e.target.value)} />
        <button type="submit">Criar</button>
      </form>
      <div className="board">
        {STAGES.map((s) => {
          const col = deals.filter((d) => d.stage === s);
          return (
            <div key={s} className="col">
              <h3>{STAGE_LABEL[s]} <small>{col.length} · {brl(col.reduce((a, d) => a + d.value, 0))}</small></h3>
              {col.map((d) => (
                <div key={d.id} className="card">
                  <strong>{d.title}</strong>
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
