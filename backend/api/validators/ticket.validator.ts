
import { z } from "zod";

// Create ticket
export const createTicketSchema = z.object({
  title: z
    .string({ error: "Ticket title is required" })
    .trim()
    .min(3, "Title must be at least 3 characters")
    .max(200, "Title cannot exceed 200 characters"),

  description: z
    .string({ error: "Description is required" })
    .trim()
    .min(5, "Description must be at least 5 characters"),

  priority: z
    .enum(["LOW", "MEDIUM", "HIGH", "URGENT"])
    .default("MEDIUM"),

  assigneeId: z
    .string()
    .uuid("Invalid assignee ID")
    .nullable()
    .optional(),
});

// Get tickets filters
export const getTicketsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),

  limit: z.coerce.number().int().min(1).max(100).default(10),

  search: z.string().trim().max(100).optional(),

  status: z
    .enum(["OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED"])
    .optional(),

  priority: z
    .enum(["LOW", "MEDIUM", "HIGH", "URGENT"])
    .optional(),

  assigneeId: z.string().uuid().optional(),

  sortOrder: z.enum(["asc", "desc"]).default("desc"),
});

// Update ticket details
export const updateTicketSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(3)
      .max(200)
      .optional(),

    description: z
      .string()
      .trim()
      .min(5)
      .optional(),

    priority: z
      .enum(["LOW", "MEDIUM", "HIGH", "URGENT"])
      .optional(),
  })
  .refine(
    (data) => Object.values(data).some((value) => value !== undefined),
    { error: "At least one field is required" },
  );

// Assign or unassign ticket
export const assignTicketSchema = z.object({
  assigneeId: z
    .string()
    .uuid("Invalid assignee ID")
    .nullable(),
});

// Update ticket status
export const updateTicketStatusSchema = z.object({
  status: z.enum(["OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED"], {
    error: "Invalid ticket status",
  }),
});

export type CreateTicketInput = z.infer<typeof createTicketSchema>;
export type GetTicketsQuery = z.infer<typeof getTicketsQuerySchema>;
export type UpdateTicketInput = z.infer<typeof updateTicketSchema>;
