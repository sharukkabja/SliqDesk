import { describe, it } from "node:test";
import assert from "node:assert/strict";

import { createSlaService } from "./sla.service";

describe("SLA Service Tests", () => {
  it("should return default settings when none exist", async () => {
    const db = {
      slaSetting: {
        findUnique: async () => null,
        upsert: async () => {
          throw new Error("Not expected");
        },
      },
    } as never;

    const service = createSlaService(db);

    const result = await service.getSlaSettings("org-123");

    assert.deepEqual(result, {
      organizationId: "org-123",
      highPriorityMinutes: 60,
      urgentPriorityMinutes: 15,
    });
  });

  it("should return existing organization SLA settings", async () => {
    const existingSettings = {
      id: "sla-123",
      organizationId: "org-123",
      highPriorityMinutes: 120,
      urgentPriorityMinutes: 30,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const db = {
      slaSetting: {
        findUnique: async () => existingSettings,
        upsert: async () => {
          throw new Error("Not expected");
        },
      },
    } as never;

    const service = createSlaService(db);
    const result = await service.getSlaSettings("org-123");

    assert.deepEqual(result, existingSettings);
  });

  it("should update SLA settings using upsert", async () => {
    const updatedSettings = {
      id: "sla-123",
      organizationId: "org-123",
      highPriorityMinutes: 120,
      urgentPriorityMinutes: 30,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    let capturedArgs: unknown;

    const db = {
      slaSetting: {
        findUnique: async () => null,
        upsert: async (args: unknown) => {
          capturedArgs = args;
          return updatedSettings;
        },
      },
    } as never;

    const service = createSlaService(db);

    const result = await service.updateSlaSettings("org-123", {
      highPriorityMinutes: 120,
      urgentPriorityMinutes: 30,
    });

    assert.deepEqual(result, updatedSettings);
    assert.deepEqual(capturedArgs, {
      where: { organizationId: "org-123" },
      update: {
        highPriorityMinutes: 120,
        urgentPriorityMinutes: 30,
      },
      create: {
        organizationId: "org-123",
        highPriorityMinutes: 120,
        urgentPriorityMinutes: 30,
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
  });
});
