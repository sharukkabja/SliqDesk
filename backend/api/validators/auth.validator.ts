import { z } from "zod";

export const signupSchema = z.object({
  organizationName: z
    .string({
      error: "Organization name is required",
    })
    .trim()
    .min(3, "Organization name must be at least 3 characters")
    .max(150, "Organization name cannot exceed 150 characters"),

  name: z
    .string({
      error: "Full name is required",
    })
    .trim()
    .min(3, "Name must be at least 3 characters")
    .max(150, "Name cannot exceed 150 characters"),

  email: z
    .string({
      error: "Email address is required",
    })
    .trim()
    .min(1, "Email address is required")
    .email("Please enter a valid email address")
    .max(255, "Email address is too long"),

  password: z
    .string({
      error: "Password is required",
    })
    .min(8, "Password must be at least 8 characters")
    .max(72, "Password cannot exceed 72 characters"),
});

export type SignupInput = z.infer<typeof signupSchema>;
