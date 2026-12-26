import { expect, it } from "vitest";
import { slaStatus } from "./sla";

const now = Date.parse("2026-01-01T12:00:00Z");
it("derives SLA status", () => {
  expect(slaStatus({}, now)).toBe("Unavailable");
  expect(slaStatus({ slaDueAt: null }, now)).toBe("No SLA");
  expect(slaStatus({ slaDueAt: "2026-01-01T11:00:00Z" }, now)).toBe("Overdue");
  expect(slaStatus({ slaDueAt: "2026-01-01T13:00:00Z" }, now)).toBe("Awaiting response");
  expect(slaStatus({ slaDueAt: "2026-01-01T11:00:00Z", firstResponseAt: "2026-01-01T10:00:00Z" }, now)).toBe(
    "Responded",
  );
});
