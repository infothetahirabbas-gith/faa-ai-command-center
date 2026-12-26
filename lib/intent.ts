// Local intent parser for English and Roman Urdu CEO commands. Maps a command
// to a governed module report or an action proposal, names the missing
// integration, and never invents a figure.
export type ApprovalLevel = "low" | "medium" | "high";
export type Intent = {
  module: string; moduleHref: string; report: string; period: string;
  missingIntegration: string; followUp: boolean;
  action: string | null; approvalLevel: ApprovalLevel;
};
type Rule = { keys: string[]; module: string; href: string; report: string; missing: string };
const RULES: Rule[] = [
  { keys: ["unanswered", "reply nahi", "jawab nahi", "ignored"], module: "WhatsApp Command Center", href: "/whatsapp/", report: "Unanswered WhatsApp conversations report", missing: "WhatsApp Business Platform" },
  { keys: ["attendance", "hazri", "leave", "chutti", "hr report"], module: "HR and Attendance", href: "/hr/", report: "HR and attendance report", missing: "HR records in the database" },
  { keys: ["why are we losing", "kyun kam", "weakness", "kamzori", "biggest problem", "masla", "root cause", "losing money", "nuqsan"], module: "AI Business Intelligence", href: "/intelligence/", report: "Business intelligence investigation", missing: "Connected source systems and the database" },
  { keys: ["knowledge", "sop", "policy document", "document dhundo"], module: "Company Knowledge Brain", href: "/knowledge/", report: "Knowledge search", missing: "S3 compatible storage and the database" },
  { keys: ["announcement", "internal message", "team ko batao"], module: "Internal Communication", href: "/communication/", report: "Internal communication summary", missing: "Database and authentication" },
  { keys: ["audit", "activity log", "kis ne kiya"], module: "Audit and Activity Logs", href: "/audit/", report: "Audit and activity report", missing: "Database audit log" },
  { keys: ["permission", "security", "access kis"], module: "Security and Permissions", href: "/security/", report: "Security and permissions report", missing: "Authentication and RBAC" },
  { keys: ["search karo", "dhundo", "find customer", "find employee"], module: "Global Search", href: "/search/", report: "Global search", missing: "Database search index" },
  { keys: ["marketing", "meta", "google ads", "campaign", "ad spend", "ads ka", "advertis", "profitable campaign"], module: "Marketing Intelligence", href: "/marketing/", report: "Marketing performance report", missing: "Meta Ads and Google Ads" },
  { keys: ["calling", "cold call", "calls ki", "kitni calls", "call report"], module: "Calling Center", href: "/calling/", report: "Calling activity report", missing: "Telephony provider" },
  { keys: ["whatsapp", "message", "inbox", "chat"], module: "WhatsApp Command Center", href: "/whatsapp/", report: "WhatsApp inbox and response report", missing: "WhatsApp Business Platform" },
  { keys: ["lead", "leads"], module: "Lead Management", href: "/leads/", report: "Lead lifecycle and leakage report", missing: "Lead sources and the CRM database" },
  { keys: ["sales", "pipeline", "quotation", "quote", "converted", "conversion"], module: "Sales", href: "/sales/", report: "Sales pipeline report", missing: "CRM database" },
  { keys: ["customer", "client"], module: "Customers", href: "/customers/", report: "Customer 360 summary", missing: "CRM database" },
  { keys: ["booking", "ticket", "visa", "umrah", "tour", "hotel", "flight"], module: "Bookings and Operations", href: "/bookings/", report: "Bookings and operations report", missing: "Bookings database" },
  { keys: ["finance", "profit", "revenue", "munafa", "paisa", "receivable", "payment", "expense", "kharcha"], module: "Finance", href: "/finance/", report: "Finance report", missing: "Finance records in the database" },
  { keys: ["employee", "staff", "team ki performance", "performance batao", "target"], module: "Employees", href: "/employees/", report: "Employee performance report", missing: "Employee records in the database" },
  { keys: ["branch", "branches", "office"], module: "Branches", href: "/branches/", report: "Branch comparison report", missing: "Confirmed branch configuration and the database" },
  { keys: ["automation", "workflow", "sla"], module: "Automation Builder", href: "/automation/", report: "Automation status report", missing: "Redis job queue and the database" },
  { keys: ["notification", "alert", "pending kaam", "task list"], module: "Notifications", href: "/notifications/", report: "Alerts and priority tasks report", missing: "Database and connected source systems" },
  { keys: ["report", "summary", "overview", "dashboard", "aaj", "today", "overall", "company", "compare", "muqabla"], module: "Executive Dashboard", href: "/", report: "Executive summary report", missing: "Connected source systems and the database" },
];
const ACTIONS: { keys: string[]; action: string; level: ApprovalLevel }[] = [
  { keys: ["refund", "delete karo", "permission change", "campaign chalao", "budget barhao"], action: "High risk business action", level: "high" },
  { keys: ["assign karo", "assign all", "transfer karo", "reassign", "follow-up task banao", "create follow-up", "task banao", "quotation banao", "target set"], action: "Business record change", level: "medium" },
  { keys: ["report banao", "export karo", "summary banao", "schedule karo"], action: "Report generation", level: "low" },
];
export function detectPeriod(text: string): string {
  const t = text.toLowerCase();
  if (/(last month|pichlay mahinay|pichle mahine)/.test(t)) return "Last month";
  if (/(is mahinay|this month|mahina|monthly|month ki|month ka)/.test(t)) return "This month";
  if (/(is haftay|this week|hafta|weekly|week)/.test(t)) return "This week";
  if (/(kal|yesterday)/.test(t)) return "Yesterday";
  if (/(aaj|today)/.test(t)) return "Today";
  return "Selected period (default: today)";
}
export function parseIntent(text: string, previous?: Intent | null): Intent {
  const t = text.toLowerCase();
  const act = ACTIONS.find((a) => a.keys.some((k) => t.includes(k)));
  const followUp = /(branch wise|employee wise|us ka|iska|wohi|same report|aur detail|each employee|har employee|compare karo|us se|un ka)/.test(t) && !!previous;
  if (followUp && previous) {
    return { ...previous, period: detectPeriod(text) === "Selected period (default: today)" ? previous.period : detectPeriod(text),
      followUp: true, action: act?.action ?? previous.action, approvalLevel: act?.level ?? previous.approvalLevel };
  }
  for (const rule of RULES) {
    if (rule.keys.some((k) => t.includes(k))) {
      return { module: rule.module, moduleHref: rule.href, report: rule.report, period: detectPeriod(text),
        missingIntegration: rule.missing, followUp: false, action: act?.action ?? null, approvalLevel: act?.level ?? "low" };
    }
  }
  if (previous) return { ...previous, followUp: true, action: act?.action ?? previous.action, approvalLevel: act?.level ?? previous.approvalLevel };
  return { module: "Executive Dashboard", moduleHref: "/", report: "Executive summary report", period: detectPeriod(text),
    missingIntegration: "Connected source systems and the database", followUp: false, action: act?.action ?? null, approvalLevel: act?.level ?? "low" };
}
export function answerFor(intent: Intent): string {
  const base = `Sach ye hai: ${intent.report} (${intent.period}) ka asal data abhi available nahi hai, main koi number invent nahi karunga. Verified fact: connected source se records analyzed 0 hain. Missing source: ${intent.missingIntegration} abhi Not connected hai. Data laane ka tareeqa: module mein record add ya import karein, ya Settings mein integration connect karein. Phir source, freshness aur records analyzed ke saath perfect info dunga.`;
  if (!intent.action) return base;
  const gate = intent.approvalLevel === "high" ? "explicit CEO approval" : intent.approvalLevel === "medium" ? "aap ki confirmation" : "aap ki instruction";
  return `${base} Proposed action: ${intent.action}. Approval level: ${intent.approvalLevel}, ${gate} chahiye. Database aur source connect hue baghair execute nahi hoga, aur backend confirm kare baghair done kabhi nahi bolunga.`;
}
export const QUICK_COMMANDS = [
  "Aaj ki complete company report do",
  "Marketing team ne kitni leads generate ki hain?",
  "Calling staff ki report dikhao",
  "WhatsApp par unanswered messages kitne hain?",
  "Is month ki sales last month se compare karo",
  "Kon se customers ko reply nahi mila?",
  "Company ki sab se bari kamzori kya hai?",
  "Employee performance batao",
  "Finance aur munafa batao",
  "Branch wise comparison dikhao",
];
