import type { Request, Response } from "express";
import { z } from "zod";

import * as commentService from "../services/comment.service";
import { createCommentSchema } from "../validators/comment.validator";
import type { AuthPayload } from "../middleware/middleware";

// Handle comment errors
const handleCommentError = (error: unknown, res: Response) => {
  const message = error instanceof Error ? error.message : "";

  if (message === "TICKET_NOT_FOUND") {
    return res.status(404).json({
      success: false,
      message: "Ticket not found",
    });
  }

  if (message === "TICKET_ACCESS_DENIED") {
    return res.status(403).json({
      success: false,
      message: "You cannot comment on this ticket",
    });
  }

  if (message === "TICKET_CLOSED") {
    return res.status(409).json({
      success: false,
      message: "Cannot add comments to a closed ticket",
    });
  }

  console.error("Comment API error:", error);

  return res.status(500).json({
    success: false,
    message: "Something went wrong",
  });
};

// Create comment
export const createComment = async (req: Request, res: Response) => {
  try {
    const ticketId = req.params.ticketId;

    if (
      typeof ticketId !== "string" ||
      !z.string().uuid().safeParse(ticketId).success
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid ticket ID",
      });
    }

    const validation = createCommentSchema.safeParse(req.body);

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
        message: "Viewers cannot create comments",
      });
    }

    const comment = await commentService.createComment(
      ticketId,
      auth.organizationId,
      auth.userId,
      auth.role,
      validation.data,
    );

    return res.status(201).json({
      success: true,
      message: "Comment added successfully",
      comment,
    });
  } catch (error) {
    return handleCommentError(error, res);
  }
};

// Get ticket comments
export const getTicketComments = async (req: Request, res: Response) => {
  try {
    const ticketId = req.params.ticketId;

    if (
      typeof ticketId !== "string" ||
      !z.string().uuid().safeParse(ticketId).success
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid ticket ID",
      });
    }

    const auth = res.locals.auth as AuthPayload;

    const comments = await commentService.getTicketComments(
      ticketId,
      auth.organizationId,
    );

    return res.status(200).json({
      success: true,
      message: "Comments fetched successfully",
      comments,
    });
  } catch (error) {
    return handleCommentError(error, res);
  }
};