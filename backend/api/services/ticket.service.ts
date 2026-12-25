
import { Prisma } from "@prisma/client";
import prisma from "../config/prisma";
import type {
  CreateTicketInput,
  GetTicketsQuery,
  UpdateTicketInput,
} from "../validators/ticket.validator";
import { createNotification, createNotifications } from "./notification.service";
import { scheduleSlaJob, removeSlaJob } from "../queues/sla.queue";

// Allowed ticket status transitions
const allowedTransitions: Record<string, string[]> = {
  OPEN: ["IN_PROGRESS"],
  IN_PROGRESS: ["OPEN", "RESOLVED"],
  RESOLVED: ["IN_PROGRESS", "CLOSED"],
  CLOSED: [],
};

// Helper: Validate active Admin/Agent assignee
const validateAssignee = async (
  tx: Prisma.TransactionClient,
  assigneeId: string,
  organizationId: string,
) => {
  const assignee = await tx.user.findFirst({
    where: {
      id: assigneeId,
      organizationId,
      isActive: true,
      role: {
        in: ["ADMIN", "AGENT"],
      },
    },
    select: {
      id: true,
    },
  });

  if (!assignee) {
    throw new Error("INVALID_ASSIGNEE");
  }
};

// 1. Create ticket
export const createTicket = async (
  data: CreateTicketInput,
  organizationId: string,
  createdById: string,
) => {
  // 1. Create ticket inside database transaction
  const ticket = await prisma.$transaction(async (tx) => {
    // Validate assignee
    if (data.assigneeId) {
      await validateAssignee(tx, data.assigneeId, organizationId);
    }

    // Get organization's SLA settings
    const slaSetting = await tx.slaSetting.findUnique({
      where: {
        organizationId,
      },
    });

    // Calculate SLA duration based on priority
    let slaMinutes: number | null = null;

    if (data.priority === "HIGH") {
      slaMinutes = slaSetting?.highPriorityMinutes ?? 60;
    } else if (data.priority === "URGENT") {
      slaMinutes = slaSetting?.urgentPriorityMinutes ?? 15;
    }

    // Calculate SLA deadline
    const slaDueAt =
      slaMinutes !== null
        ? new Date(Date.now() + slaMinutes * 60 * 1000)
        : null;

    // Create ticket
    return tx.ticket.create({
      data: {
        title: data.title,
        description: data.description,
        priority: data.priority,
        status: "OPEN",
        organizationId,
        createdById,
        assigneeId: data.assigneeId ?? null,
        slaDueAt,
      },
      select: {
        id: true,
        title: true,
        description: true,
        status: true,
        priority: true,
        organizationId: true,
        createdById: true,
        assigneeId: true,
        slaDueAt: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  });

  // 2. Schedule SLA job after transaction commits
  if (ticket.slaDueAt) {
    try {
      await scheduleSlaJob(
        ticket.id,
        organizationId,
        ticket.slaDueAt,
      );
    } catch (error) {
      console.error(
        `Failed to schedule SLA job for ticket ${ticket.id}:`,
        error,
      );
    }
  }

  // 3. Return created ticket
  return ticket;
};


// 2. Get tickets with search, filters and pagination
export const getTickets = async (
  organizationId: string,
  filters: GetTicketsQuery,
) => {
  const {
    page,
    limit,
    search,
    status,
    priority,
    assigneeId,
    sortOrder,
  } = filters;

  const where: Prisma.TicketWhereInput = {
    organizationId,

    ...(status && { status }),
    ...(priority && { priority }),
    ...(assigneeId && { assigneeId }),

    ...(search && {
      OR: [
        {
          title: {
            contains: search,
            mode: "insensitive",
          },
        },
        {
          description: {
            contains: search,
            mode: "insensitive",
          },
        },
      ],
    }),
  };

  const [tickets, total] = await prisma.$transaction([
    prisma.ticket.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: {
        createdAt: sortOrder,
      },
      select: {
        id: true,
        title: true,
        description: true,
        status: true,
        priority: true,
        organizationId: true,
        createdById: true,
        assigneeId: true,
        createdAt: true,
        updatedAt: true,
      },
    }),

    prisma.ticket.count({ where }),
  ]);

  return {
    tickets,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

// 3. Get ticket details with comments
export const getTicketById = async (
  ticketId: string,
  organizationId: string,
) => {
  const ticket = await prisma.ticket.findFirst({
    where: {
      id: ticketId,
      organizationId,
    },
    include: {
      createdBy: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
      assignee: {
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
        },
      },
      comments: {
        orderBy: {
          createdAt: "asc",
        },
        include: {
          author: {
            select: {
              id: true,
              name: true,
              email: true,
              role: true,
            },
          },
        },
      },
    },
  });

  if (!ticket) {
    throw new Error("TICKET_NOT_FOUND");
  }

  return ticket;
};

// 4. Update ticket title, description or priority
export const updateTicket = async (
  ticketId: string,
  organizationId: string,
  userId: string,
  role: "ADMIN" | "AGENT",
  data: UpdateTicketInput,
) => {
  // 1. Update ticket inside transaction
  const result = await prisma.$transaction(
    async (tx) => {
      const ticket = await tx.ticket.findFirst({
        where: {
          id: ticketId,
          organizationId,
        },
      });

      if (!ticket) {
        throw new Error("TICKET_NOT_FOUND");
      }

      // Agent can update only assigned or unassigned tickets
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

      // Check whether priority has actually changed
      const priorityChanged =
        data.priority !== undefined &&
        data.priority !== ticket.priority;

      // Keep existing SLA deadline by default
      let slaDueAt = ticket.slaDueAt;

      // Recalculate SLA only if:
      // - Priority has changed
      // - First response has not been received
      // - SLA has not already been breached
      const shouldRescheduleSla =
        priorityChanged &&
        !ticket.firstResponseAt &&
        !ticket.slaBreachedAt;

      if (shouldRescheduleSla) {
        let slaMinutes: number | null = null;

        if (data.priority === "HIGH") {
          const slaSetting = await tx.slaSetting.findUnique({
            where: {
              organizationId,
            },
          });

          slaMinutes = slaSetting?.highPriorityMinutes ?? 60;
        } else if (data.priority === "URGENT") {
          const slaSetting = await tx.slaSetting.findUnique({
            where: {
              organizationId,
            },
          });

          slaMinutes = slaSetting?.urgentPriorityMinutes ?? 15;
        }

        // LOW / MEDIUM priorities have no first-response SLA
        slaDueAt =
          slaMinutes !== null
            ? new Date(Date.now() + slaMinutes * 60 * 1000)
            : null;
      }

      // Update ticket
      const updatedTicket = await tx.ticket.update({
        where: {
          id_organizationId: {
            id: ticketId,
            organizationId,
          },
        },
        data: {
          ...(data.title !== undefined && {
            title: data.title,
          }),
          ...(data.description !== undefined && {
            description: data.description,
          }),
          ...(data.priority !== undefined && {
            priority: data.priority,
          }),
          ...(shouldRescheduleSla && {
            slaDueAt,
          }),
        },
        select: {
          id: true,
          title: true,
          description: true,
          status: true,
          priority: true,
          assigneeId: true,
          slaDueAt: true,
          updatedAt: true,
        },
      });

      return {
        updatedTicket,
        shouldRescheduleSla,
      };
    },
    {
      isolationLevel: "Serializable",
    },
  );

  const { updatedTicket, shouldRescheduleSla } = result;

  // 2. Reschedule BullMQ job after transaction commits
  if (shouldRescheduleSla) {
    try {
      if (updatedTicket.slaDueAt) {
        await scheduleSlaJob(
          updatedTicket.id,
          organizationId,
          updatedTicket.slaDueAt,
        );
      } else {
        await removeSlaJob(updatedTicket.id);
      }
    } catch (error) {
      console.error(
        `Failed to reschedule SLA job for ticket ${updatedTicket.id}:`,
        error,
      );
    }
  }

  // 3. Return updated ticket
  return updatedTicket;
};


// 5. Assign or unassign ticket
export const assignTicket = async (
  ticketId: string,
  organizationId: string,
  userId: string,
  role: "ADMIN" | "AGENT",
  assigneeId: string | null,
) => {
  // Step 1: Update ticket inside transaction
  const updatedTicket = await prisma.$transaction(
    async (tx) => {
      const ticket = await tx.ticket.findFirst({
        where: {
          id: ticketId,
          organizationId,
        },
      });

      if (!ticket) {
        throw new Error("TICKET_NOT_FOUND");
      }

      // Agent can update only assigned or unassigned tickets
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

      if (assigneeId) {
        await validateAssignee(tx, assigneeId, organizationId);
      }

      return tx.ticket.update({
        where: {
          id_organizationId: {
            id: ticketId,
            organizationId,
          },
        },
        data: {
          assigneeId,
        },
        select: {
          id: true,
          title: true,
          status: true,
          priority: true,
          assigneeId: true,
          updatedAt: true,
        },
      });
    },
    {
      isolationLevel: "Serializable",
    },
  );

  // Step 2: Send notification after transaction commits
  // Notify only when assignment actually changes
  if (
    updatedTicket.assigneeId &&
    updatedTicket.assigneeId !== userId
  ) {
    try {
      await createNotification({
        organizationId,
        userId: updatedTicket.assigneeId,
        ticketId: updatedTicket.id,
        type: "TICKET_ASSIGNED",
        title: "Ticket assigned to you",
        message: `You have been assigned ticket: ${updatedTicket.title}`,
      });
    } catch (error) {
      console.error("Ticket assignment notification failed:", error);
    }
  }

  // Step 3: Return updated ticket
  return updatedTicket;
};


// 6. Update ticket status
export const updateTicketStatus = async (
  ticketId: string,
  organizationId: string,
  userId: string,
  role: "ADMIN" | "AGENT",
  newStatus: "OPEN" | "IN_PROGRESS" | "RESOLVED" | "CLOSED",
) => {
  // Step 1: Update ticket inside transaction
  const updatedTicket = await prisma.$transaction(
    async (tx) => {
      const ticket = await tx.ticket.findFirst({
        where: {
          id: ticketId,
          organizationId,
        },
      });

      if (!ticket) {
        throw new Error("TICKET_NOT_FOUND");
      }

      // Agent can update only assigned or unassigned tickets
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

      if (ticket.status === newStatus) {
        throw new Error("SAME_STATUS");
      }

      const allowed = allowedTransitions[ticket.status] ?? [];

      if (!allowed.includes(newStatus)) {
        throw new Error("INVALID_STATUS_TRANSITION");
      }

      return tx.ticket.update({
        where: {
          id_organizationId: {
            id: ticketId,
            organizationId,
          },
        },
        data: {
          status: newStatus,
        },
        select: {
          id: true,
          title: true,
          status: true,
          priority: true,
          assigneeId: true,
          createdById: true,
          updatedAt: true,
        },
      });
    },
    {
      isolationLevel: "Serializable",
    },
  );

  // Step 2: Notify ticket creator and assignee
  const recipientIds = [
    updatedTicket.createdById,
    updatedTicket.assigneeId,
  ].filter((id): id is string => id !== null);

  try {
    await createNotifications(
      recipientIds,
      {
        organizationId,
        ticketId: updatedTicket.id,
        type:
          newStatus === "RESOLVED"
            ? "TICKET_RESOLVED"
            : "STATUS_CHANGED",
        title: "Ticket status updated",
        message: `Ticket "${updatedTicket.title}" status changed to ${newStatus}.`,
      },
      userId,
    );
  } catch (error) {
    console.error("Ticket status notification failed:", error);
  }

  // Step 3: Return updated ticket
  return updatedTicket;
};


// Get all available assignees for dropdown
export const getTicketAssignees = async (organizationId: string) => {
  return prisma.user.findMany({
    where: {
      organizationId,
      isActive: true,
      role: {
        in: ["ADMIN", "AGENT"],
      },
    },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
    },
    orderBy: {
      name: "asc",
    },
  });
};