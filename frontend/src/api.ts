export type Company = { id: number; name: string; industry: string | null; website: string | null };
export type Contact = { id: number; name: string; email: string | null; phone: string | null; company_id: number | null };
export type Stage = "lead" | "qualified" | "proposal" | "won" | "lost";
export type Deal = { id: number; title: string; value: number; stage: Stage; contact_id: number | null };

export const STAGES: Stage[] = ["lead", "qualified", "proposal", "won", "lost"];
export const STAGE_LABEL: Record<Stage, string> = {
  lead: "Lead", qualified: "Qualificado", proposal: "Proposta", won: "Ganho", lost: "Perdido",
};

async function req<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`/api${path}`, { headers: { "Content-Type": "application/json" }, ...init });
  if (!res.ok) throw new Error(`${res.status} ${await res.text()}`);
  return res.status === 204 ? (undefined as T) : res.json();
}

export const api = {
  companies: () => req<Company[]>("/companies"),
  contacts: () => req<Contact[]>("/contacts"),
  createContact: (c: Partial<Contact>) => req<Contact>("/contacts", { method: "POST", body: JSON.stringify(c) }),
  deleteContact: (id: number) => req<void>(`/contacts/${id}`, { method: "DELETE" }),
  deals: () => req<Deal[]>("/deals"),
  createDeal: (d: Partial<Deal>) => req<Deal>("/deals", { method: "POST", body: JSON.stringify(d) }),
  moveDeal: (id: number, stage: Stage) => req<Deal>(`/deals/${id}`, { method: "PATCH", body: JSON.stringify({ stage }) }),
};
