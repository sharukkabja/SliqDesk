import { useQuery } from "@tanstack/react-query";
import { useAuth } from "../../contexts/AuthContext";
import { listAssignees } from "../../services/ticket/ticket.service";

export const STATUSES = ["OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED"] as const;
export const PRIORITIES = ["LOW", "MEDIUM", "HIGH", "URGENT"] as const;
export const label = (v: string) => v.charAt(0) + v.slice(1).toLowerCase().replace("_", " ");
export const field =
  "rounded-md border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900";
export const button = "rounded-md bg-teal-700 px-3 py-2 text-sm font-medium text-white disabled:opacity-60";
export const badge: Record<(typeof PRIORITIES)[number], string> = {
  LOW: "bg-slate-200 text-slate-800",
  MEDIUM: "bg-blue-100 text-blue-800",
  HIGH: "bg-orange-100 text-orange-800",
  URGENT: "bg-red-100 text-red-800",
};
export function useAssignees() {
  const user = useAuth().user;
  return (
    useQuery({ queryKey: ["assignees", user?.id], queryFn: listAssignees, enabled: user?.role !== "VIEWER" }).data ?? []
  );
}
