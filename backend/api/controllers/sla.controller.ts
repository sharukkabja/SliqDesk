import type { Request, Response } from "express";

import {
  getSlaSettings,
  updateSlaSettings,
} from "../services/sla.service";

import {
  updateSlaSettingsSchema,
} from "../validators/sla.validator";

export const getSettings = async (
  req: Request,
  res: Response,
) => {
  try {
    const { organizationId } = res.locals.auth;

    const settings = await getSlaSettings(organizationId);

    return res.status(200).json({
      success: true,
      message: "SLA settings fetched successfully",
      data: settings,
    });
  } catch (error) {
    console.error("Get SLA settings error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch SLA settings",
    });
  }
};

export const updateSettings = async (
  req: Request,
  res: Response,
) => {
  try {
    const { organizationId } = res.locals.auth;

    const validation = updateSlaSettingsSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: validation.error.issues[0].message,
      });
    }

    const settings = await updateSlaSettings(
      organizationId,
      validation.data,
    );

    return res.status(200).json({
      success: true,
      message: "SLA settings updated successfully",
      data: settings,
    });
  } catch (error) {
    console.error("Update SLA settings error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update SLA settings",
    });
  }
};