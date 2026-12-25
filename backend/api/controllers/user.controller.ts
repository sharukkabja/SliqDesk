
import type { Request, Response } from "express";
import * as userService from "../services/user.service";
import {
  createUserSchema,
  updateUserRoleSchema,
  getUsersQuerySchema,
} from "../validators/user.validator";
import type { AuthPayload } from "../middleware/middleware";

// 1. Create member
export const createUser = async (req: Request, res: Response) => {
  try {
    const validation = createUserSchema.safeParse(req.body);

    if (!validation.success) {
      const firstError = validation.error.issues[0];

      return res.status(400).json({
        success: false,
        message: firstError.message,
        field: firstError.path.join("."),
      });
    }

    const auth = res.locals.auth as AuthPayload;

    const user = await userService.createUser(
      validation.data,
      auth.organizationId,
    );

    return res.status(201).json({
      success: true,
      message: "Member created successfully",
      data: user,
    });
  } catch (error) {
    console.error("Create user error:", error);

    if (error instanceof Error && error.message === "EMAIL_ALREADY_EXISTS") {
      return res.status(409).json({
        success: false,
        message: "Email is already registered",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Something went wrong while creating member",
    });
  }
};

// 2. Update member role
export const updateUserRole = async (req: Request, res: Response) => {
  try {
    const userId = req.params.userId;

    if (typeof userId !== "string" || !userId.trim()) {
    return res.status(400).json({
        success: false,
        message: "Valid User ID is required",
    });
    }

    const validation = updateUserRoleSchema.safeParse(req.body);

    if (!validation.success) {
      const firstError = validation.error.issues[0];

      return res.status(400).json({
        success: false,
        message: firstError.message,
        field: firstError.path.join("."),
      });
    }

    const auth = res.locals.auth as AuthPayload;

    const user = await userService.updateUserRole(
      userId,
      auth.organizationId,
      auth.userId,
      validation.data.role,
    );

    return res.status(200).json({
      success: true,
      message: "Member role updated successfully",
      data: user,
    });
  } catch (error) {
    console.error("Update user role error:", error);

    if (error instanceof Error) {
      switch (error.message) {
        case "USER_NOT_FOUND":
          return res.status(404).json({
            success: false,
            message: "Member not found in your organization",
          });

        case "CANNOT_CHANGE_OWN_ROLE":
          return res.status(400).json({
            success: false,
            message: "You cannot change your own role",
          });

        case "LAST_ADMIN_REQUIRED":
          return res.status(409).json({
            success: false,
            message: "Your organization must have at least one active Admin",
          });
      }
    }

    return res.status(500).json({
      success: false,
      message: "Something went wrong while updating member role",
    });
  }
};

// 3. Deactivate member
export const deactivateUser = async (req: Request, res: Response) => {
  try {
    const userId = req.params.userId;

    if (typeof userId !== "string" || !userId.trim()) {
    return res.status(400).json({
        success: false,
        message: "Valid User ID is required",
    });
    }

    const auth = res.locals.auth as AuthPayload;

    const user = await userService.deactivateUser(
      userId,
      auth.organizationId,
      auth.userId,
    );

    return res.status(200).json({
      success: true,
      message: "Member deactivated successfully",
      data: user,
    });
  } catch (error) {
    console.error("Deactivate user error:", error);

    if (error instanceof Error) {
      switch (error.message) {
        case "USER_NOT_FOUND":
          return res.status(404).json({
            success: false,
            message: "Member not found in your organization",
          });

        case "CANNOT_DEACTIVATE_SELF":
          return res.status(400).json({
            success: false,
            message: "You cannot deactivate your own account",
          });

        case "LAST_ADMIN_REQUIRED":
          return res.status(409).json({
            success: false,
            message: "Your organization must have at least one active Admin",
          });
      }
    }

    return res.status(500).json({
      success: false,
      message: "Something went wrong while deactivating member",
    });
  }
};

// 4. Get organization members
export const getUsers = async (req: Request, res: Response) => {
  try {
    const validation = getUsersQuerySchema.safeParse(req.body);

    if (!validation.success) {
      const firstError = validation.error.issues[0];

      return res.status(400).json({
        success: false,
        message: firstError.message,
        field: firstError.path.join("."),
      });
    }

    const auth = res.locals.auth as AuthPayload;

    const result = await userService.getUsers(
      auth.organizationId,
      validation.data,
    );

    return res.status(200).json({
      success: true,
      message: "Members fetched successfully",
      data: result.users,
      pagination: result.pagination,
    });
  } catch (error) {
    console.error("Get users error:", error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong while fetching members",
    });
  }
};
