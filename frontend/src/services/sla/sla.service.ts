import type { SlaSettings } from "../../types";
import { api } from "../api/axios";

export const getSla = async () => (await api.get<{ data: SlaSettings }>("/sla-settings")).data.data;
export const updateSla = async (body: Pick<SlaSettings, "highPriorityMinutes" | "urgentPriorityMinutes">) =>
  (await api.patch<{ data: SlaSettings }>("/sla-settings", body)).data.data;
