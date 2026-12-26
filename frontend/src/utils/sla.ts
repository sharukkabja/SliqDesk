export interface SlaFields {
  slaDueAt?: string | null;
  firstResponseAt?: string | null;
  slaBreachedAt?: string | null;
}
export type SlaStatus = "Unavailable" | "No SLA" | "Overdue" | "Responded" | "Awaiting response";

export function slaStatus(t: SlaFields, now = Date.now()): SlaStatus {
  if (t.slaDueAt === undefined) return "Unavailable"; // the API didn't send SLA fields
  if (t.slaBreachedAt) return "Overdue";
  if (t.slaDueAt === null) return "No SLA";
  if (t.firstResponseAt) return "Responded";
  return Date.parse(t.slaDueAt) < now ? "Overdue" : "Awaiting response";
}
