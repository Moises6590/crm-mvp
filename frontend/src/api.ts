export type Company = { id: number; name: string; industry: string | null; website: string | null };
export type Contact = { id: number; name: string; email: string | null; phone: string | null; company_id: number | null };
export type Stage = "lead" | "qualified" | "proposal" | "won" | "lost";
export type Deal = { id: number; title: string; value: number; stage: Stage; contact_id: number | null };
export type ActivityType = "call" | "email" | "meeting" | "note";
export type Activity = { id: number; type: ActivityType; note: string; deal_id: number; created_at: string };

export type ImportResult = { imported: number; failed: { line: number; name: string; reason: string }[] };

export const ACTIVITY_TYPES:ActivityType[] = ["call", "email", "meeting", "note"];
export const ACTIVITY_LABEL: Record<ActivityType, string> = {
  call: "Ligação", email: "E-mail", meeting: "Reunião", note: "Nota",
};

export const STAGES: Stage[] = ["lead", "qualified", "proposal", "won", "lost"];
export const STAGE_LABEL: Record<Stage, string> = {
  lead: "Lead", qualified: "Qualificado", proposal: "Proposta", won: "Ganho", lost: "Perdido",
};

let sessionExpired = () => {};
export const onSessionExpired = (fn: () => void) => { sessionExpired = fn; };

async function req<T>(path: string, init?: RequestInit): Promise<T> {
  // Fastify rejects a JSON content type with an empty body (e.g. DELETE).
  const headers: HeadersInit = init?.body ? { "Content-Type": "application/json" } : {};
  const res = await fetch(`/api${path}`, { headers, ...init });
  if (res.status === 401 && path !== "/login") sessionExpired();
  if (!res.ok) throw new Error(`${res.status} ${await res.text()}`);
  return res.status === 204 ? (undefined as T) : res.json();
}

export const api = {
  me: () => req<{ email: string }>("/me"),
  login: (email: string, password: string) => req<{ email: string }>("/login", { method: "POST", body: JSON.stringify({ email, password }) }),
  logout: () => req<void>("/logout", { method: "POST" }),
  companies: () => req<Company[]>("/companies"),
  createCompany: (c: Omit<Company, "id">) => req<Company>("/companies", { method: "POST", body: JSON.stringify(c) }),
  updateCompany: (id: number, c: Omit<Company, "id">) => req<Company>(`/companies/${id}`, { method: "PATCH", body: JSON.stringify(c) }),
  deleteCompany: (id: number) => req<void>(`/companies/${id}`, { method: "DELETE" }),
  contacts: () => req<Contact[]>("/contacts"),
  createContact: (c: Partial<Contact>) => req<Contact>("/contacts", { method: "POST", body: JSON.stringify(c) }),
  updateContact: (id: number, c: Partial<Contact>) => req<Contact>(`/contacts/${id}`, { method: "PATCH", body: JSON.stringify(c) }),
  deleteContact: (id: number) => req<void>(`/contacts/${id}`, { method: "DELETE" }),
  importContacts: (csv: string) => req<ImportResult>("/contacts/import", { method: "POST", body: JSON.stringify({ csv }) }),
  deals: () => req<Deal[]>("/deals"),
  createDeal: (d: Partial<Deal>) => req<Deal>("/deals", { method: "POST", body: JSON.stringify(d) }),
  moveDeal: (id: number, stage: Stage) => req<Deal>(`/deals/${id}`, { method: "PATCH", body: JSON.stringify({ stage }) }),
  activities: (dealId: number) => req<Activity[]>(`/deals/${dealId}/activities`),
  createActivity: (dealId: number, a: Pick<Activity, "type" | "note">) =>
    req<Activity>(`/deals/${dealId}/activities`, { method: "POST", body: JSON.stringify(a) }),
};
