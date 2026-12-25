import prisma from "../config/prisma";
import type { CreateCommentInput } from "../validators/comment.validator";
import { createNotifications } from "./notification.service";
import { removeSlaJob } from "../queues/sla.queue";

type StaffRole = "ADMIN" | "AGENT";

// Create comment
export const createComment = async (
  ticketId: string,
  organizationId: string,
  userId: string,
  role: StaffRole,
  data: CreateCommentInput,
) => {
  const result = await prisma.$transaction(async (tx) => {
    const ticket = await tx.ticket.findFirst({
      where: {
        id: ticketId,
        organizationId,
      },
      select: {
        id: true,
        status: true,
        assigneeId: true,
        createdById: true,
        firstResponseAt: true,
      },
    });

    if (!ticket) {
      throw new Error("TICKET_NOT_FOUND");
    }

    // Agent can comment only on assigned or unassigned tickets
    if (
      role === "AGENT" &&
      ticket.assigneeId !== null &&
      ticket.assigneeId !== userId
    ) {
      throw new Error("TICKET_ACCESS_DENIED");
    }

    if (ticket.status === "CLOSED") {
      throw new Error("TICKET_CLOSED");
    }

    // Create comment
    const comment = await tx.comment.create({
      data: {
        ticketId,
        organizationId,
        authorId: userId,
        body: data.body,
      },
      select: {
        id: true,
        ticketId: true,
        body: true,
        createdAt: true,
        author: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
          },
        },
      },
    });

    // Record first Admin/Agent response only once
    let firstResponseRecorded = false;

    if (
      (role === "ADMIN" || role === "AGENT") &&
      !ticket.firstResponseAt
    ) {
      const updated = await tx.ticket.updateMany({
        where: {
          id: ticketId,
          organizationId,
          firstResponseAt: null,
        },
        data: {
          firstResponseAt: new Date(),
        },
      });

      firstResponseRecorded = updated.count > 0;
    }

    return {
      comment,
      firstResponseRecorded,
      recipientIds: [
        ticket.createdById,
        ticket.assigneeId,
      ].filter((id): id is string => id !== null),
    };
  });

  // Remove pending SLA job after first response
  if (result.firstResponseRecorded) {
    try {
      await removeSlaJob(ticketId);

      console.log(
        `SLA job removed after first response for ticket: ${ticketId}`,
      );
    } catch (error) {
      console.error(
        `Failed to remove SLA job for ticket ${ticketId}:`,
        error,
      );
    }
  }

  // Send NEW_COMMENT notifications after transaction commits
  try {
    await createNotifications(
      result.recipientIds,
      {
        organizationId,
        ticketId,
        type: "NEW_COMMENT",
        title: "New ticket comment",
        message: `${result.comment.author.name} added a comment on ticket: ${result.comment.ticketId}`,
      },
      userId,
    );
  } catch (error) {
    console.error(
      `Failed to send comment notifications for ticket ${ticketId}:`,
      error,
    );
  }

  return result.comment;
};


// Get ticket comments
export const getTicketComments = async (
  ticketId: string,
  organizationId: string,
) => {
  const ticket = await prisma.ticket.findFirst({
    where: {
      id: ticketId,
      organizationId,
    },
    select: {
      id: true,
    },
  });

  if (!ticket) {
    throw new Error("TICKET_NOT_FOUND");
  }

  return prisma.comment.findMany({
    where: {
      ticketId,
      organizationId,
    },
    select: {
      id: true,
      ticketId: true,
      body: true,
      createdAt: true,
      author: {
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
        },
      },
    },
    orderBy: {
      createdAt: "asc",
    },
  });
};