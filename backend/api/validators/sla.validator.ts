import { z } from "zod";

export const updateSlaSettingsSchema = z
  .object({
    highPriorityMinutes: z
      .number()
      .int("HIGH priority SLA must be an integer")
      .min(1, "HIGH priority SLA must be at least 1 minute")
      .max(10080, "HIGH priority SLA cannot exceed 7 days")
      .optional(),

    urgentPriorityMinutes: z
      .number()
      .int("URGENT priority SLA must be an integer")
      .min(1, "URGENT priority SLA must be at least 1 minute")
      .max(10080, "URGENT priority SLA cannot exceed 7 days")
      .optional(),
  })
  .refine(
    (data) => data.highPriorityMinutes !== undefined || data.urgentPriorityMinutes !== undefined,
    {
      message: "At least one SLA setting must be provided",
    },
  );

export type UpdateSlaSettingsInput = z.infer<typeof updateSlaSettingsSchema>;
