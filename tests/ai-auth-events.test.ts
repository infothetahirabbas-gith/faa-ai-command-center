import { describe, expect, it } from "vitest";
import { can, branchScoped, ANONYMOUS_CONTEXT } from "@/lib/auth";
import { executeTool, assistantAnswer, AI_TOOLS } from "@/lib/server/ai-tools";
import { EVENT_TYPES, EventDedupe, idempotencyKey, makeEvent } from "@/lib/server/events";
import { makeAuditEntry, redact } from "@/lib/server/audit";
import { integrationStatus, INTEGRATIONS } from "@/lib/integrations";
import { CONNECTORS } from "@/lib/server/connectors";
import { parseIntent } from "@/lib/intent";

describe("authorization scaffold", () => {
  it("CEO has finance and approval, sales does not have finance", () => {
    expect(can("ceo", "finance.view")).toBe(true);
    expect(can("sales", "finance.view")).toBe(false);
    expect(can("viewer", "audit.view")).toBe(false);
  });
  it("ordinary roles are branch scoped, CEO and admin are not", () => {
    expect(branchScoped("sales")).toBe(true);
    expect(branchScoped("ceo")).toBe(false);
  });
  it("anonymous context cannot execute AI tools", () => {
    const result = executeTool("executive_report", { period: "today" }, ANONYMOUS_CONTEXT);
    expect(result.status).toBe("forbidden");
  });
  it("authenticated CEO tool call is governed and not connected", () => {
    const result = executeTool("executive_report", { period: "today" },
      { role: "ceo", userId: "u1", branchId: null, authenticated: true });
    expect(result.status).toBe("not_connected");
    expect(result.audit.action).toBe("ai.tool.executive_report");
  });
  it("medium action tool proposes, never executes", () => {
    const result = executeTool("assign_leads", { leadIds: ["l1"], employeeId: "e1" },
      { role: "ceo", userId: "u1", branchId: null, authenticated: true });
    expect(result.status).toBe("proposed");
    expect(result.message).toContain("Nothing was changed");
  });
  it("tool schema validation names missing arguments", () => {
    const result = executeTool("employee_report", { period: "today" },
      { role: "ceo", userId: "u1", branchId: null, authenticated: true });
    expect(result.status).toBe("validation_error");
    expect(result.message).toContain("employeeId");
  });
  it("every tool has a permission and approval level", () => {
    expect(AI_TOOLS.every((t) => t.permission && t.approvalLevel)).toBe(true);
  });
});

describe("events, audit, integrations", () => {
  it("idempotency keys are deterministic and dedupe works", () => {
    const a = idempotencyKey("lead.created", "l1", "meta");
    expect(a).toBe(idempotencyKey("lead.created", "l1", "meta"));
    const dedupe = new EventDedupe();
    expect(dedupe.accept(a)).toBe(true);
    expect(dedupe.accept(a)).toBe(false);
    expect(EVENT_TYPES).toContain("booking.confirmed");
    expect(makeEvent("payment.received", "p1", "finance").idempotencyKey).toContain("payment.received");
  });
  it("audit redacts secrets", () => {
    const entry = makeAuditEntry({ action: "test", metadata: { api_key: "x", nested: { token: "y", ok: 1 } } });
    expect(JSON.stringify(entry)).not.toContain('"x"');
    expect(redact({ password: "p" })).toEqual({ password: "[redacted]" });
  });
  it("configured is not connected", () => {
    const db = INTEGRATIONS.find((i) => i.id === "database")!;
    expect(integrationStatus({}, db)).toBe("not_connected");
    expect(integrationStatus({ DATABASE_URL: "postgres://example" }, db)).toBe("configured_not_verified");
  });
  it("connector sync without credentials fails honestly", async () => {
    const result = await CONNECTORS[0].sync({});
    expect(result.status).toBe("not_connected");
    expect(result.recordsRead).toBeNull();
    expect(result.error).toContain("Awaiting owner credentials");
  });
});

describe("assistant commands from PRD and prompt", () => {
  const cases: [string, string][] = [
    ["Show me all unanswered WhatsApp messages", "WhatsApp Command Center"],
    ["Kon se customers ko reply nahi mila?", "WhatsApp Command Center"],
    ["Calling staff ki report dikhao", "Calling Center"],
    ["Marketing team ne kitni leads generate ki hain?", "Marketing Intelligence"],
    ["Is month ki sales last month se compare karo", "Sales"],
    ["Why are we losing customers?", "AI Business Intelligence"],
    ["Attendance report do", "HR and Attendance"],
    ["Audit log dikhao", "Audit and Activity Logs"],
  ];
  it.each(cases)("%s maps to %s", (command, module) => {
    expect(parseIntent(command).module).toBe(module);
  });
  it("action command proposes with approval level and blocked reason", () => {
    const result = assistantAnswer("Create follow-up tasks for all these customers, assign karo");
    expect(result.actionProposal?.executable).toBe(false);
    expect(result.answer).toContain("done kabhi nahi bolunga");
  });
  it("follow-up keeps context", () => {
    const first = parseIntent("Marketing report do");
    const second = parseIntent("Now show me each employee", first);
    expect(second.module).toBe("Marketing Intelligence");
    expect(second.followUp).toBe(true);
  });
});
