import type { TicketListItem, User } from "../types";
type Actor = Pick<User, "id" | "role">;
type Target = Pick<TicketListItem, "status" | "assigneeId">;

/** UI visibility only; the backend enforces access. Covers edit, assign, status and comment. */
export function canModifyTicket(user: Actor, ticket: Target): boolean {
  if (ticket.status === "CLOSED" || user.role === "VIEWER") return false;
  return user.role === "ADMIN" || ticket.assigneeId === null || ticket.assigneeId === user.id;
}
