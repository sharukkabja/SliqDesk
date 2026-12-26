import { describe, expect, it } from "vitest";
import { canModifyTicket } from "./permissions";

const agent = { id: "a", role: "AGENT" as const };
describe("canModifyTicket", () => {
  it("lets agents change own or unassigned tickets only", () => {
    expect(canModifyTicket(agent, { status: "OPEN", assigneeId: "a" })).toBe(true);
    expect(canModifyTicket(agent, { status: "OPEN", assigneeId: null })).toBe(true);
    expect(canModifyTicket(agent, { status: "OPEN", assigneeId: "b" })).toBe(false);
  });
  it("keeps viewers and closed tickets read-only", () => {
    expect(canModifyTicket({ id: "v", role: "VIEWER" }, { status: "OPEN", assigneeId: null })).toBe(false);
    expect(canModifyTicket({ id: "x", role: "ADMIN" }, { status: "CLOSED", assigneeId: null })).toBe(false);
  });
});
