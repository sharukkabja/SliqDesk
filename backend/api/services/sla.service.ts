import prisma from "../config/prisma";
import type { UpdateSlaSettingsInput } from "../validators/sla.validator";

// Get organization SLA settings
export const getSlaSettings = async (
  organizationId: string,
) => {
  const settings = await prisma.slaSetting.findUnique({
    where: {
      organizationId,
    },
    select: {
      id: true,
      organizationId: true,
      highPriorityMinutes: true,
      urgentPriorityMinutes: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  // Return default settings if organization has no saved settings
  if (!settings) {
    return {
      organizationId,
      highPriorityMinutes: 60,
      urgentPriorityMinutes: 15,
    };
  }

  return settings;
};

// Update organization SLA settings
export const updateSlaSettings = async (
  organizationId: string,
  data: UpdateSlaSettingsInput,
) => {
  return prisma.slaSetting.upsert({
    where: {
      organizationId,
    },

    // Update existing settings
    update: {
      ...data,
    },

    // Create settings if they don't exist
    create: {
      organizationId,
      highPriorityMinutes: data.highPriorityMinutes ?? 60,
      urgentPriorityMinutes: data.urgentPriorityMinutes ?? 15,
    },

    select: {
      id: true,
      organizationId: true,
      highPriorityMinutes: true,
      urgentPriorityMinutes: true,
      createdAt: true,
      updatedAt: true,
    },
  });
};