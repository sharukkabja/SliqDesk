import { describe, it } from "node:test";
import assert from "node:assert/strict";

import { updateSlaSettingsSchema } from "./sla.validator";

describe("SLA Validator Tests", () => {
  it("should accept valid HIGH priority SLA", () => {
    const result = updateSlaSettingsSchema.safeParse({
      highPriorityMinutes: 60,
    });

    assert.equal(result.success, true);
  });

  it("should accept valid URGENT priority SLA", () => {
    const result = updateSlaSettingsSchema.safeParse({
      urgentPriorityMinutes: 15,
    });

    assert.equal(result.success, true);
  });

  it("should reject empty SLA settings", () => {
    const result = updateSlaSettingsSchema.safeParse({});

    assert.equal(result.success, false);
  });

  it("should reject SLA duration below 1 minute", () => {
    const result = updateSlaSettingsSchema.safeParse({
      highPriorityMinutes: 0,
    });

    assert.equal(result.success, false);
  });

  it("should reject SLA duration above 7 days", () => {
    const result = updateSlaSettingsSchema.safeParse({
      urgentPriorityMinutes: 10081,
    });

    assert.equal(result.success, false);
  });

  it("should reject decimal SLA duration", () => {
    const result = updateSlaSettingsSchema.safeParse({
      highPriorityMinutes: 60.5,
    });

    assert.equal(result.success, false);
  });

  it("should accept both valid SLA settings", () => {
    const result = updateSlaSettingsSchema.safeParse({
      highPriorityMinutes: 120,
      urgentPriorityMinutes: 30,
    });

    assert.equal(result.success, true);
  });
});
