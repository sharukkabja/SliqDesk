import { z } from "zod";

export const createCommentSchema = z.object({
  body: z
    .string({ error: "Comment is required" })
    .trim()
    .min(1, "Comment cannot be empty")
    .max(5000, "Comment cannot exceed 5000 characters"),
});

export type CreateCommentInput = z.infer<typeof createCommentSchema>;
