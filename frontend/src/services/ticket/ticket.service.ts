import type { Pagination, Role, Staff, TicketDetail, TicketListItem, TicketPriority, TicketStatus } from "../../types";
import { api } from "../api/axios";

interface Page<T> {
  data: T[];
  pagination: Pagination;
}
export interface TicketFilters {
  limit?: number;
  status?: TicketStatus;
  priority?: TicketPriority;
  assigneeId?: string;
  page?: number;
  search?: string;
  sortOrder?: "asc" | "desc";
}

// The backend reads ticket filters from the query string of a POST.
export const listTickets = async (params: TicketFilters) =>
  (await api.post<Page<TicketListItem>>("/tickets", null, { params })).data;
export const countTickets = async (filters: TicketFilters) =>
  (await listTickets({ ...filters, limit: 1 })).pagination.total;
// User filters go in the body; isActive defaults to true.
export const countUsers = async (role?: Role) =>
  (await api.post<Page<unknown>>("/users", { limit: 1, role })).data.pagination.total;

export interface TicketInput {
  title: string;
  description: string;
  priority: TicketPriority;
}
export const createTicket = async (body: TicketInput & { assigneeId: string | null }) =>
  (await api.post<{ data: TicketListItem }>("/ticket/create", body)).data.data;
export const getTicket = async (id: string) => (await api.get<{ data: TicketDetail }>(`/tickets/${id}`)).data.data;
export const updateTicket = (id: string, body: Partial<TicketInput>) => api.patch(`/tickets/${id}`, body);
export const assignTicket = (id: string, assigneeId: string | null) =>
  api.patch(`/tickets/${id}/assign`, { assigneeId });
export const setStatus = (id: string, status: TicketStatus) => api.patch(`/tickets/${id}/status`, { status });
export const addComment = (id: string, body: string) => api.post(`/tickets/${id}/comments`, { body });
// Staff only; the response key is "assignees", not "data".
export const listAssignees = async () => (await api.post<{ assignees: Staff[] }>("/tickets/assignees")).data.assignees;
