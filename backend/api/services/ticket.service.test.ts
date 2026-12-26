import { after, describe, it } from "node:test";
import assert from "node:assert/strict";
import { slaQueue } from "../queues/sla.queue";
import redisConnection from "../config/redis";
import { createTicketService } from "./ticket.service";

interface MockTicket {
  id: string;
  organizationId: string;
  title: string;
  status: string;
  priority: string;
  assigneeId: string | null;
  createdById: string;
  updatedAt?: Date;
}

interface MockTransaction {
  ticket: {
    findFirst: () => Promise<MockTicket | null>;
    update: () => Promise<MockTicket | undefined>;
  };
}

const createMockDb = (ticket: MockTicket | null, updatedTicket?: MockTicket) => {
  return {
    ticket: {
      findFirst: async () => ticket,
      update: async () => updatedTicket,
    },
    $transaction: async (callback: (transaction: MockTransaction) => unknown) =>
      callback({
        ticket: {
          findFirst: async () => ticket,
          update: async () => updatedTicket,
        },
      }),
  } as never;
};

const sampleTicket = {
  id: "ticket-123",
  organizationId: "org-123",
  title: "Test ticket",
  status: "OPEN",
  priority: "MEDIUM",
  assigneeId: null,
  createdById: "user-123",
};

const updatedTicket = {
  ...sampleTicket,
  status: "IN_PROGRESS",
  updatedAt: new Date(),
};

describe("Ticket Service Tests", () => {
  it("should retrieve an existing ticket", async () => {
    const db = createMockDb(sampleTicket);
    const service = createTicketService(db, (async () => []) as never);

    const result = await service.getTicketById("ticket-123", "org-123");

    assert.equal(result.id, "ticket-123");
    assert.equal(result.organizationId, "org-123");
  });

  it("should throw TICKET_NOT_FOUND for missing ticket", async () => {
    const db = createMockDb(null);
    const service = createTicketService(db, (async () => []) as never);

    await assert.rejects(service.getTicketById("missing-ticket", "org-123"), {
      message: "TICKET_NOT_FOUND",
    });
  });

  it("should successfully transition OPEN to IN_PROGRESS", async () => {
    const db = createMockDb(sampleTicket, updatedTicket);
    const service = createTicketService(db, (async () => []) as never);

    const result = await service.updateTicketStatus(
      "ticket-123",
      "org-123",
      "user-123",
      "ADMIN",
      "IN_PROGRESS",
    );

    assert.equal(result.status, "IN_PROGRESS");
  });

  it("should reject an invalid OPEN to CLOSED transition", async () => {
    const db = createMockDb(sampleTicket);
    const service = createTicketService(db, (async () => []) as never);

    await assert.rejects(
      service.updateTicketStatus("ticket-123", "org-123", "user-123", "ADMIN", "CLOSED"),
      { message: "INVALID_STATUS_TRANSITION" },
    );
  });

  it("should deny an agent access to another agent's ticket", async () => {
    const assignedTicket = {
      ...sampleTicket,
      assigneeId: "another-agent",
    };

    const db = createMockDb(assignedTicket);
    const service = createTicketService(db, (async () => []) as never);

    await assert.rejects(
      service.updateTicketStatus("ticket-123", "org-123", "current-agent", "AGENT", "IN_PROGRESS"),
      { message: "TICKET_ACCESS_DENIED" },
    );
  });
});
after(async () => {
  await slaQueue.close();
  await redisConnection.quit();
});
