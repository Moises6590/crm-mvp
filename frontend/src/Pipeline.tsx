import { useEffect, useState } from "react";
import { api, STAGES, STAGE_LABEL, type Deal, type Stage } from "./api";
import { DealDetail } from "./DealDetail";
import { brl } from "./format";

export function Pipeline() {
  const [deals, setDeals] = useState<Deal[]>([]);
  const [title, setTitle] = useState("");
  const [openId, setOpenId] = useState<number | null>(null);
  const load = () => api.deals().then(setDeals);
  useEffect(() => { load(); }, []);

  async function move(id: number, stage: Stage) {
    await api.moveDeal(id, stage);
    load();
  }

  const open = deals.find((d) => d.id === openId);
  if (open) return <DealDetail deal={open} onBack={() => setOpenId(null)} onMove={(stage) => move(open.id, stage)} />;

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
