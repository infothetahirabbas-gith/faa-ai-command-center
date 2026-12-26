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
// ur-PK recognition returns Urdu script; map common command words to the
// Roman Urdu vocabulary the parser understands, so spoken Urdu works.
const URDU_WORDS: [RegExp, string][] = [
  [/آج/g, "aaj"], [/کی/g, "ki"], [/کا/g, "ka"], [/کے/g, "ke"], [/سیلز|فروخت/g, "sales"],
  [/رپورٹ/g, "report"], [/دکھاؤ|دکھائیں/g, "dikhao"], [/کھولو|کھولیں/g, "kholo"],
  [/واٹس ایپ/g, "whatsapp"], [/جواب نہیں|بغیر جواب/g, "unanswered"], [/ملازم/g, "employee"],
  [/نام/g, "name"], [/تلاش|ڈھونڈو/g, "search"], [/حذف|ہٹاؤ/g, "remove"], [/شامل|نیا/g, "add"],
  [/مارکیٹنگ/g, "marketing"], [/لیڈز/g, "leads"], [/کسٹمر|گاہک/g, "customer"],
  [/بکنگ/g, "bookings"], [/مالیات|فنانس/g, "finance"], [/ترتیبات/g, "settings"],
  [/دو|دیں/g, "do"], [/بتاؤ|بتائیں/g, "batao"], [/کتنی|کتنے/g, "kitni"], [/ہے|ہیں/g, "hai"],
];
export function normalizeUrduCommand(raw: string): string {
  let out = raw;
  for (const [re, word] of URDU_WORDS) out = out.replace(re, ` ${word} `);
  return out.replace(/\s+/g, " ").trim();
}
export function parseVoiceCommand(raw: string): VoiceAction {
  const text = normalizeUrduCommand(raw.trim());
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

// Assistant language: Roman Urdu by default, Urdu script toggle, English
// only when the user writes English or selects it. Accuracy guardrails:
// only entered or connected data, source and missing sources always stated,
// numbers, names and dates are never invented.
export type AssistantLanguage = "roman-urdu" | "urdu" | "english";
export const DEFAULT_ASSISTANT_LANGUAGE: AssistantLanguage = "roman-urdu";
export function detectAssistantLanguage(text: string, selected: AssistantLanguage = DEFAULT_ASSISTANT_LANGUAGE): AssistantLanguage {
  if (/[\u0600-\u06FF]/.test(text)) return "urdu";
  if (selected === "english") return "english";
  const englishSignals = /\b(show|give|what|how|why|open|report of|sales today|employee report|please|the|and)\b/i;
  const urduSignals = /\b(aaj|ki|ka|ke|do|dikhao|batao|kitni|kitne|kyun|hai|hain|karo|kholo|wala|wali|mujhe|mera|meri)\b/i;
  if (englishSignals.test(text) && !urduSignals.test(text)) return "english";
  return selected === "urdu" ? "urdu" : "roman-urdu";
}
export function missingDataAnswerRomanUrdu(moduleName: string, missing: string): string {
  return [
    `Sach ye hai: ${moduleName} ka asal data abhi available nahi hai, is liye main koi number, naam ya date invent nahi karunga.`,
    `Verified fact: connected source se records analyzed 0 hain.`,
    `Missing source: ${missing} abhi Not connected hai.`,
    `Data laane ka tareeqa: module mein record add ya CSV/JSON import karein, ya Settings mein integration connect karein. Phir main source, period aur records analyzed ke saath perfect info dunga.`,
    `AI interpretation, prediction aur recommendation data ke baghair nahi di jayegi, taake info hamesha accurate rahe.`,
  ].join(" ");
}
export function accuracySections(input: { verified: string; calculated: string; recordsAnalyzed: number; missingSources: string[] }): string {
  return [
    `Verified fact: ${input.verified}`,
    `Calculated metric: ${input.calculated}`,
    `Records analyzed: ${input.recordsAnalyzed}. Source: entered ya connected records only.`,
    `Missing sources: ${input.missingSources.length ? input.missingSources.join(", ") : "koi nahi"}.`,
    `AI interpretation, prediction aur recommendation alag se label hongi, verified fact se mix nahi hongi.`,
  ].join(" ");
}
