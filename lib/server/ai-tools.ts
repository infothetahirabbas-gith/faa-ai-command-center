import { can, type AuthContext, type Permission } from "@/lib/auth";
import { parseIntent, answerFor } from "@/lib/intent";
import { makeAuditEntry, type AuditEntry } from "./audit";

// Permission aware AI tool layer. The LLM will call these governed tools with
// strict argument schemas. It never queries the database directly, customer
// text is untrusted, and every call produces an audit entry.
export type AiTool = {
  name: string; description: string; permission: Permission;
  requiredArgs: string[]; approvalLevel: "low" | "medium" | "high";
};
export const AI_TOOLS: AiTool[] = [
  { name: "executive_report", description: "Company report for a period", permission: "dashboard.view", requiredArgs: ["period"], approvalLevel: "low" },
  { name: "marketing_report", description: "Campaign and spend analysis", permission: "marketing.view", requiredArgs: ["period"], approvalLevel: "low" },
  { name: "lead_report", description: "Lead lifecycle and leakage", permission: "leads.view", requiredArgs: ["period"], approvalLevel: "low" },
  { name: "calling_report", description: "Calling team activity", permission: "calling.view", requiredArgs: ["period"], approvalLevel: "low" },
  { name: "whatsapp_unanswered", description: "Unanswered conversations and owners", permission: "whatsapp.view", requiredArgs: [], approvalLevel: "low" },
  { name: "employee_report", description: "One employee performance with context", permission: "employees.view", requiredArgs: ["employeeId", "period"], approvalLevel: "low" },
  { name: "finance_report", description: "Revenue, collections and profit", permission: "finance.view", requiredArgs: ["period"], approvalLevel: "low" },
  { name: "assign_leads", description: "Assign unassigned leads to an employee", permission: "leads.assign", requiredArgs: ["leadIds", "employeeId"], approvalLevel: "medium" },
  { name: "create_followup_tasks", description: "Create follow-up tasks from records", permission: "leads.assign", requiredArgs: ["customerIds"], approvalLevel: "medium" },
  { name: "financial_change", description: "Refunds and financial record changes", permission: "actions.approve", requiredArgs: ["recordId", "reason"], approvalLevel: "high" },
];
export type ToolResult = {
  tool: string; status: "forbidden" | "validation_error" | "not_connected" | "proposed";
  message: string; audit: AuditEntry;
};
export function executeTool(name: string, args: Record<string, unknown>, ctx: AuthContext): ToolResult {
  const tool = AI_TOOLS.find((t) => t.name === name);
  if (!tool) {
    return { tool: name, status: "validation_error", message: `Unknown tool: ${name}.`,
      audit: makeAuditEntry({ action: `ai.tool.${name}`, actorRole: ctx.role, result: "failed" }) };
  }
  if (!ctx.authenticated || !can(ctx.role, tool.permission)) {
    return { tool: name, status: "forbidden",
      message: "Permission denied. Authenticated session with the required role is needed. Voice alone never authorizes access.",
      audit: makeAuditEntry({ action: `ai.tool.${name}`, actorRole: ctx.role, approvalLevel: tool.approvalLevel, result: "failed" }) };
  }
  const missing = tool.requiredArgs.filter((a) => args[a] === undefined || args[a] === "");
  if (missing.length) {
    return { tool: name, status: "validation_error", message: `Missing required arguments: ${missing.join(", ")}.`,
      audit: makeAuditEntry({ action: `ai.tool.${name}`, actorRole: ctx.role, approvalLevel: tool.approvalLevel, result: "failed" }) };
  }
  return { tool: name, status: tool.approvalLevel === "low" ? "not_connected" : "proposed",
    message: tool.approvalLevel === "low"
      ? "Data unavailable from the connected source. The tool is governed and ready; connect the source system and database."
      : `Proposed at ${tool.approvalLevel} approval level. Execution waits for approval and a connected backend. Nothing was changed.`,
    audit: makeAuditEntry({ action: `ai.tool.${name}`, actorRole: ctx.role, approvalLevel: tool.approvalLevel,
      result: tool.approvalLevel === "low" ? "blocked_not_connected" : "proposed" }) };
}
export function assistantAnswer(command: string, previousModule?: string | null) {
  const intent = parseIntent(command, previousModule ? parseIntent(previousModule) : null);
  return {
    command, intent, answer: answerFor(intent),
    reportCard: {
      report: intent.report, period: intent.period, source: `Not connected (${intent.missingIntegration})`,
      freshness: "No sync has run", recordsAnalyzed: null, missingSources: [intent.missingIntegration],
      verifiedData: null, calculatedMetrics: null,
      interpretation: "No interpretation is offered without verified records.",
      recommendation: `Connect ${intent.missingIntegration} in Settings and Integrations.`,
    },
    actionProposal: intent.action ? {
      action: intent.action, approvalLevel: intent.approvalLevel, executable: false,
      blockedReason: "Database and source systems are not connected. Approval is recorded as a proposal only.",
    } : null,
    audit: makeAuditEntry({ action: "ai.assistant.command", command, interpretation: intent.report,
      approvalLevel: intent.approvalLevel, result: "blocked_not_connected" }),
  };
}
