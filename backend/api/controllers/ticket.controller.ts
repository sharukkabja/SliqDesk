
import type { Request, Response } from "express";

import * as ticketService from "../services/ticket.service";

import {
  createTicketSchema,
  getTicketsQuerySchema,
  updateTicketSchema,
  assignTicketSchema,
  updateTicketStatusSchema,
} from "../validators/ticket.validator";

import type { AuthPayload } from "../middleware/middleware";

// Common error handler
const handleTicketError = (error: unknown, res: Response) => {
  console.error("Ticket API error:", error);

  if (error instanceof Error) {
    switch (error.message) {
      case "INVALID_ASSIGNEE":
        return res.status(400).json({
          success: false,
          message: "Assignee must be an active Admin or Agent in your organization",
        });

      case "TICKET_NOT_FOUND":
        return res.status(404).json({
          success: false,
          message: "Ticket not found in your organization",
        });

      case "TICKET_CLOSED":
        return res.status(409).json({
          success: false,
          message: "Closed tickets cannot be modified",
        });

      case "SAME_STATUS":
        return res.status(400).json({
          success: false,
          message: "Ticket already has this status",
        });

      case "INVALID_STATUS_TRANSITION":
        return res.status(409).json({
          success: false,
          message: "This ticket status transition is not allowed",
        });
    }
  }

  return res.status(500).json({
    success: false,
    message: "Something went wrong while processing ticket",
  });
};

// Helper to validate ticket ID from route params
const getTicketId = (req: Request): string | null => {
  const ticketId = req.params.ticketId;

  if (typeof ticketId !== "string" || !ticketId.trim()) {
    return null;
  }

  return ticketId;
};

// 1. Create ticket
export const createTicket = async (req: Request, res: Response) => {
  try {
    const validation = createTicketSchema.safeParse(req.body);

    if (!validation.success) {
      const firstError = validation.error.issues[0];

      return res.status(400).json({
        success: false,
        message: firstError.message,
        field: firstError.path.join("."),
      });
    }

    const auth = res.locals.auth as AuthPayload;

    const ticket = await ticketService.createTicket(
      validation.data,
      auth.organizationId,
      auth.userId,
    );

    return res.status(201).json({
      success: true,
      message: "Ticket created successfully",
      data: ticket,
    });
  } catch (error) {
    return handleTicketError(error, res);
  }
};

// 2. Get tickets with filters and pagination
export const getTickets = async (req: Request, res: Response) => {
  try {
    const validation = getTicketsQuerySchema.safeParse(req.query);

    if (!validation.success) {
      const firstError = validation.error.issues[0];

      return res.status(400).json({
        success: false,
        message: firstError.message,
        field: firstError.path.join("."),
      });
    }

    const auth = res.locals.auth as AuthPayload;

    const result = await ticketService.getTickets(
      auth.organizationId,
      validation.data,
    );

    return res.status(200).json({
      success: true,
      message: "Tickets fetched successfully",
      data: result.tickets,
      pagination: result.pagination,
    });
  } catch (error) {
    return handleTicketError(error, res);
  }
};

// 3. Get ticket details with comments
export const getTicketById = async (req: Request, res: Response) => {
  try {
    const ticketId = getTicketId(req);

    if (!ticketId) {
      return res.status(400).json({
        success: false,
        message: "Valid ticket ID is required",
      });
    }

    const auth = res.locals.auth as AuthPayload;

    const ticket = await ticketService.getTicketById(
      ticketId,
      auth.organizationId,
    );

    return res.status(200).json({
      success: true,
      message: "Ticket fetched successfully",
      data: ticket,
    });
  } catch (error) {
    return handleTicketError(error, res);
  }
};

// 4. Update ticket details
export const updateTicket = async (req: Request, res: Response) => {
  try {
    const ticketId = getTicketId(req);

    if (!ticketId) {
      return res.status(400).json({
        success: false,
        message: "Valid ticket ID is required",
      });
    }

    const validation = updateTicketSchema.safeParse(req.body);

    if (!validation.success) {
      const firstError = validation.error.issues[0];

      return res.status(400).json({
        success: false,
        message: firstError.message,
        field: firstError.path.join("."),
      });
    }

    const auth = res.locals.auth as AuthPayload;

    if (auth.role !== "ADMIN" && auth.role !== "AGENT") {
        return res.status(403).json({
            success: false,
            message: "Viewers cannot update tickets",
        });
    }

    const ticket = await ticketService.updateTicket(
      ticketId,
      auth.organizationId,
      auth.userId,
      auth.role,
      validation.data,
    );

    return res.status(200).json({
      success: true,
      message: "Ticket updated successfully",
      data: ticket,
    });
  } catch (error) {
    return handleTicketError(error, res);
  }
};

// 5. Assign or unassign ticket
export const assignTicket = async (req: Request, res: Response) => {
  try {
    const ticketId = getTicketId(req);

    if (!ticketId) {
      return res.status(400).json({
        success: false,
        message: "Valid ticket ID is required",
      });
    }

    const validation = assignTicketSchema.safeParse(req.body);

    if (!validation.success) {
      const firstError = validation.error.issues[0];

      return res.status(400).json({
        success: false,
        message: firstError.message,
        field: firstError.path.join("."),
      });
    }

    const auth = res.locals.auth as AuthPayload;

    if (auth.role !== "ADMIN" && auth.role !== "AGENT") {
        return res.status(403).json({
            success: false,
            message: "Viewers cannot update tickets",
        });
    }

    const ticket = await ticketService.assignTicket(
      ticketId,
      auth.organizationId,
      auth.userId,
      auth.role,
      validation.data.assigneeId,
    );

    return res.status(200).json({
      success: true,
      message: "Ticket assignment updated successfully",
      data: ticket,
    });
  } catch (error) {
    return handleTicketError(error, res);
  }
};

// 6. Update ticket status
export const updateTicketStatus = async (
  req: Request,
  res: Response,
) => {
  try {
    const ticketId = getTicketId(req);

    if (!ticketId) {
      return res.status(400).json({
        success: false,
        message: "Valid ticket ID is required",
      });
    }

    const validation = updateTicketStatusSchema.safeParse(req.body);

    if (!validation.success) {
      const firstError = validation.error.issues[0];

      return res.status(400).json({
        success: false,
        message: firstError.message,
        field: firstError.path.join("."),
      });
    }

    const auth = res.locals.auth as AuthPayload;

    if (auth.role !== "ADMIN" && auth.role !== "AGENT") {
        return res.status(403).json({
            success: false,
            message: "Viewers cannot update tickets",
        });
    }

    const ticket = await ticketService.updateTicketStatus(
                    ticketId,
                    auth.organizationId,
                    auth.userId,
                    auth.role,
                    validation.data.status,
                );

    return res.status(200).json({
      success: true,
      message: "Ticket status updated successfully",
      data: ticket,
    });
  } catch (error) {
    return handleTicketError(error, res);
  }
};

// Get ticket assignees
export const getTicketAssignees = async (
  req: Request,
  res: Response,
) => {
  try {
    const auth = res.locals.auth as AuthPayload;

    const assignees = await ticketService.getTicketAssignees(
      auth.organizationId,
    );

    return res.status(200).json({
      success: true,
      message: "Assignees fetched successfully",
      assignees,
    });
  } catch (error) {
    console.error("Get ticket assignees error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch assignees",
    });
  }
};