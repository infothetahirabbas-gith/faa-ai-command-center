// Voice command parser, English and Roman Urdu. Pure and tested; the
// Assistant executes the parsed action on entered local records only,
// with click confirmation for add and remove.
export type VoiceAction =
  | { kind: "open"; module: string; href: string }
  | { kind: "report"; module: string | null }
  | { kind: "sales_today" }
  | { kind: "whatsapp_unanswered" }
  | { kind: "employee_report"; name: string }
  | { kind: "add"; module: string; name: string; role: string }
  | { kind: "search"; query: string }
  | { kind: "remove"; name: string }
  | { kind: "unknown" };

const MODULE_WORDS: Record<string, string> = {
  dashboard: "", home: "", assistant: "assistant", marketing: "marketing", lead: "leads", leads: "leads",
  calling: "calling", call: "calling", whatsapp: "whatsapp", sales: "sales", sale: "sales",
  customer: "customers", customers: "customers", booking: "bookings", bookings: "bookings",
  finance: "finance", employee: "employees", employees: "employees", staff: "employees",
  branch: "branches", branches: "branches", report: "reports", reports: "reports",
  automation: "automation", notification: "notifications", notifications: "notifications",
  hr: "hr", attendance: "hr", intelligence: "intelligence", knowledge: "knowledge",
  communication: "communication", search: "search", settings: "settings", security: "security", audit: "audit",
};
const ROLE_WORDS: [RegExp, string][] = [
  [/super admin/i, "Super Admin"], [/\bgm\b|general manager/i, "GM (General Manager)"],
  [/branch manager/i, "Branch Manager"], [/team lead/i, "Team Lead"], [/manager/i, "Manager"],
  [/sales/i, "Sales Executive"], [/calling/i, "Calling Agent"], [/support/i, "Support"],
  [/operations/i, "Operations"], [/finance/i, "Finance"], [/\bhr\b/i, "HR"],
];
function moduleIn(text: string): string | null {
  for (const word of text.toLowerCase().replace(/[^a-z ]/g, " ").split(/\s+/)) {
    if (word in MODULE_WORDS) return MODULE_WORDS[word];
  }
  return null;
}
function cleanName(raw: string): string {
  return raw.replace(/\b(super admin|general manager|gm|branch manager|team lead|manager|sales executive|calling agent|support|operations|finance|hr|ko|ka|ki|please|plz)\b/gi, "")
    .replace(/\s+/g, " ").trim().replace(/\b\w/g, (c) => c.toUpperCase());
}
export function parseVoiceCommand(raw: string): VoiceAction {
  const text = raw.trim();
  const low = text.toLowerCase();
  if (!text) return { kind: "unknown" };
  if (/(whatsapp|message).*(unanswered|jawab nahi|pending)|(unanswered|jawab nahi).*(whatsapp|message)/.test(low)) return { kind: "whatsapp_unanswered" };
  if (/(sales|sale).*(aaj|today|aj ki)|(aaj|today).*(sales|sale)/.test(low)) return { kind: "sales_today" };
  const remove = low.match(/^(remove|delete|hatao|nikalo)\s+(.+)$/) || low.match(/^(.+?)\s+(ko\s+)?(remove|delete|hatao)\s*(karo|kar do|kr do)?$/);
  if (remove) return { kind: "remove", name: cleanName(remove[2] && /^(remove|delete|hatao|nikalo)$/.test(remove[1]) ? remove[2] : remove[1]) };
  const add = low.match(/^(add|naya|new)\s+(employee|staff|customer|lead|caller|contact|user|super admin|gm)?\s*(.+)$/);
  if (add && add[3]) {
    const role = ROLE_WORDS.find(([re]) => re.test(low))?.[1] ?? (add[2] === "super admin" ? "Super Admin" : add[2] === "gm" ? "GM (General Manager)" : "Other");
    const module = add[2] === "customer" ? "customers" : add[2] === "lead" ? "leads" : add[2] === "caller" || add[2] === "contact" ? "calling" : "employees";
    return { kind: "add", module, name: cleanName(add[3]), role };
  }
  const empReport = low.match(/^(.+?)\s+(ki|ka)?\s*(employee\s+)?report/);
  if (empReport && !/^(aaj|today|complete|overall|company|sales|marketing)/.test(low) && !(empReport[1].trim() in MODULE_WORDS)) {
    return { kind: "employee_report", name: cleanName(empReport[1]) };
  }
  const search = low.match(/^(search|dhundo|dhoondo|find)\s+(.+)$/);
  if (search) return { kind: "search", query: search[2].trim() };
  if (/^(open|kholo|show|dikhao|jao)\b/.test(low) || /\b(kholo|open karo|dikhao)\b/.test(low)) {
    const slug = moduleIn(low);
    if (slug !== null) return { kind: "open", module: slug || "dashboard", href: slug ? `/${slug}/` : "/" };
  }
  if (/(report|data|totals|summary|dikhao|show)/.test(low)) return { kind: "report", module: moduleIn(low) };
  const slug = moduleIn(low);
  if (slug !== null && low.split(/\s+/).length <= 3) return { kind: "open", module: slug || "dashboard", href: slug ? `/${slug}/` : "/" };
  return { kind: "unknown" };
}
