import type { Notification, Pagination } from "../../types";
import { api } from "../api/axios";

interface Result {
  notifications: Notification[];
  pagination: Pagination;
  unreadCount: number;
}
// Listing is a POST with a JSON body.
export const listNotifications = async (page: number, limit: number) =>
  (await api.post<{ data: Result }>("/notifications", { page, limit })).data.data;
export const markRead = (id: string) => api.patch(`/notifications/${id}/read`);
export const markAllRead = () => api.patch("/notifications/read-all");
