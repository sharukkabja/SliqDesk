import prisma from "../config/prisma";
import type { UpdateSlaSettingsInput } from "../validators/sla.validator";

export const createSlaService = (db: typeof prisma) => {
  const getSlaSettings = async (organizationId: string) => {
    const settings = await db.slaSetting.findUnique({
      where: { organizationId },
      select: {
        id: true,
        organizationId: true,
        highPriorityMinutes: true,
        urgentPriorityMinutes: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!settings) {
      return {
        organizationId,
        highPriorityMinutes: 60,
        urgentPriorityMinutes: 15,
      };
    }

    return settings;
  };

  const updateSlaSettings = async (organizationId: string, data: UpdateSlaSettingsInput) => {
    return db.slaSetting.upsert({
      where: { organizationId },
      update: { ...data },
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

  return { getSlaSettings, updateSlaSettings };
};

const slaService = createSlaService(prisma);

export const getSlaSettings = slaService.getSlaSettings;
export const updateSlaSettings = slaService.updateSlaSettings;
