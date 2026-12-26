import type { Pagination, Role, User } from "../../types";
import { api } from "../api/axios";

// Listing is a POST with a JSON body; isActive must be the string "true" or "false".
export interface UserFilters {
  page: number;
  limit: number;
  search?: string;
  role?: Role;
  isActive: "true" | "false";
}
export const listUsers = async (filters: UserFilters) =>
  (await api.post<{ data: User[]; pagination: Pagination }>("/users", filters)).data;
export const createUser = (body: { name: string; email: string; password: string; role: "AGENT" | "VIEWER" }) =>
  api.post("/user/create", body);
export const updateRole = (id: string, role: Role) => api.patch(`/user/${id}/role`, { role });
export const deactivateUser = (id: string) => api.patch(`/user/${id}/deactivate`);
