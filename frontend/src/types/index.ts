// Derived from the backend services. Dates assume JSON serialisation.
export type Role = "ADMIN" | "AGENT" | "VIEWER";
export type TicketStatus = "OPEN" | "IN_PROGRESS" | "RESOLVED" | "CLOSED";
export type TicketPriority = "LOW" | "MEDIUM" | "HIGH" | "URGENT";

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  organizationId: string;
  isActive: boolean;
  createdAt: string;
}
export type Person = Pick<User, "id" | "name" | "email">;
export type Staff = Person & Pick<User, "role">;

export interface TicketListItem {
  id: string;
  title: string;
  description: string;
  status: TicketStatus;
  priority: TicketPriority;
  organizationId: string;
  createdById: string;
  assigneeId: string | null;
  createdAt: string;
  updatedAt: string;
  // Not in the list response yet; shown once the backend selects them.
  slaDueAt?: string | null;
  firstResponseAt?: string | null;
  slaBreachedAt?: string | null;
}
export interface Comment {
  id: string;
  ticketId: string;
  body: string;
  createdAt: string;
  author: Staff;
}
export interface TicketDetail extends TicketListItem {
  slaDueAt: string | null;
  firstResponseAt: string | null;
  slaBreachedAt: string | null;
  createdBy: Person;
  assignee: Staff | null;
  comments: Comment[];
}
export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}
export interface Notification {
  id: string;
  ticketId: string | null;
  title: string;
  message: string;
  type: "TICKET_ASSIGNED" | "NEW_COMMENT" | "STATUS_CHANGED" | "SLA_WARNING" | "SLA_BREACHED" | "TICKET_RESOLVED";
  isRead: boolean;
  readAt: string | null;
  createdAt: string;
}
export interface SlaSettings {
  highPriorityMinutes: number;
  urgentPriorityMinutes: number;
  updatedAt?: string;
}
