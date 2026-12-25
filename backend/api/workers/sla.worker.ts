
import { Worker } from "bullmq";
import Redis from "ioredis";

import prisma from "../config/prisma";
import { SLA_QUEUE_NAME, type SlaJobData } from "../queues/sla.queue";
import { createNotifications } from "../services/notification.service";

const workerRedisConnection = new Redis({
  host: process.env.REDIS_HOST || "localhost",
  port: Number(process.env.REDIS_PORT) || 6379,
  maxRetriesPerRequest: null,
});

export const slaWorker = new Worker<SlaJobData>(
  SLA_QUEUE_NAME,

  async (job) => {
    const { ticketId, organizationId } = job.data;

    console.log(`Processing SLA job for ticket: ${ticketId}`);

    // Step 1: Fetch ticket
    const ticket = await prisma.ticket.findFirst({
      where: {
        id: ticketId,
        organizationId,
      },
      select: {
        id: true,
        title: true,
        priority: true,
        slaDueAt: true,
        createdById: true,
        assigneeId: true,
        firstResponseAt: true,
        slaBreachedAt: true,
      },
    });

    if (!ticket) {
      console.log("SLA skipped: Ticket not found");
      return;
    }

    // Step 2: Only HIGH and URGENT tickets have SLA
    if (
      ticket.priority !== "HIGH" &&
      ticket.priority !== "URGENT"
    ) {
      console.log("SLA skipped: Ticket priority does not require SLA");
      return;
    }

    if (!ticket.slaDueAt) {
      console.log("SLA skipped: No SLA deadline configured");
      return;
    }

    // Step 3: Check whether first response was received
    // If the ticket was already breached, continue so failed
    // notifications can be retried.
    if (ticket.firstResponseAt && !ticket.slaBreachedAt) {
      console.log("SLA completed: First response already received");
      return;
    }

    // Step 4: Make sure the actual deadline has passed
    if (
      !ticket.slaBreachedAt &&
      ticket.slaDueAt.getTime() > Date.now()
    ) {
      console.log("SLA skipped: Deadline has not passed yet");
      return;
    }

    // Step 5: Mark ticket as overdue exactly once
    if (!ticket.slaBreachedAt) {
      const updated = await prisma.ticket.updateMany({
        where: {
          id: ticketId,
          organizationId,
          priority: {
            in: ["HIGH", "URGENT"],
          },
          slaDueAt: {
            lte: new Date(),
          },
          firstResponseAt: null,
          slaBreachedAt: null,
        },
        data: {
          isOverdue: true,
          slaBreachedAt: new Date(),
        },
      });

      if (updated.count === 0) {
        // Another worker may have processed the ticket already.
        // Check whether it was actually breached.
        const latestTicket = await prisma.ticket.findFirst({
          where: {
            id: ticketId,
            organizationId,
          },
          select: {
            slaBreachedAt: true,
          },
        });

        if (!latestTicket?.slaBreachedAt) {
          console.log("SLA skipped: Ticket was updated or deadline changed");
          return;
        }
      }
    }

    // Step 6: Find ALL active members of the organization
    const members = await prisma.user.findMany({
      where: {
        organizationId,
        isActive: true,
      },
      select: {
        id: true,
      },
    });

    const recipientIds = members.map((member) => member.id);

    if (recipientIds.length === 0) {
      console.log("SLA alert: No active organization members found");
      return;
    }

    // Step 7: Find notifications already created for this ticket.
    // This prevents duplicate notifications when BullMQ retries.
    const existingNotifications = await prisma.notification.findMany({
      where: {
        organizationId,
        ticketId,
        type: "SLA_BREACHED",
        userId: {
          in: recipientIds,
        },
      },
      select: {
        userId: true,
      },
    });

    const notifiedUserIds = new Set(
      existingNotifications.map((notification) => notification.userId),
    );

    const pendingRecipientIds = recipientIds.filter(
      (userId) => !notifiedUserIds.has(userId),
    );

    // Step 8: Notify remaining organization members
    if (pendingRecipientIds.length > 0) {
      await createNotifications(
        pendingRecipientIds,
        {
          organizationId,
          ticketId,
          type: "SLA_BREACHED",
          title: "Ticket SLA breached",
          message: `No first response was received within the SLA time for ticket: ${ticket.title}`,
        },
      );
    }

    console.log(
      `SLA breach processed for ticket: ${ticketId}. ` +
      `Notified ${pendingRecipientIds.length} members.`,
    );
  },

  {
    connection: workerRedisConnection,
    concurrency: 5,
  },
);

slaWorker.on("completed", (job) => {
  console.log(`SLA job completed: ${job.id}`);
});

slaWorker.on("failed", (job, error) => {
  console.error(`SLA job failed: ${job?.id}`, error);
});

slaWorker.on("error", (error) => {
  console.error("SLA Worker error:", error);
});
