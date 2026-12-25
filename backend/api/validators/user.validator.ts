import { z } from "zod";

export const createUserSchema = z.object({
  name: z
    .string({ error: "Name is required" })
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(150, "Name cannot exceed 150 characters"),

  email: z
    .string({ error: "Email is required" })
    .trim()
    .email("Please enter a valid email address")
    .max(255, "Email is too long"),

  password: z
    .string({ error: "Password is required" })
    .min(8, "Password must be at least 8 characters")
    .max(72, "Password cannot exceed 72 characters"),

  role: z.enum(["AGENT", "VIEWER"], {
    error: "Role must be AGENT or VIEWER",
  }),
});

export const updateUserRoleSchema = z.object({
  role: z.enum(["ADMIN", "AGENT", "VIEWER"], {
    error: "Invalid user role",
  }),
});

export type CreateUserInput = z.infer<typeof createUserSchema>;


export const getUsersQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),

  limit: z.coerce.number().int().min(1).max(100).default(10),

  search: z.string().trim().max(100).optional(),

  role: z.enum(["ADMIN", "AGENT", "VIEWER"]).optional(),

  isActive: z
    .enum(["true", "false"])
    .optional()
    .transform((value) => {
      if (value === undefined) return undefined;
      return value === "true";
    }),
});

export type GetUsersQuery = z.infer<typeof getUsersQuerySchema>;
