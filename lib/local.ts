// Fully working credential-free layer. Records entered in this browser are
// real user-entered records stored durably in localStorage, always labelled
// local workspace data, never company data from connected sources. Every
// calculation below runs only over records the user actually entered.
export type LocalRecord = {
  id: string; module: string; title: string; detail: string; status: string;
  owner: string; branch: string; value: number | null;
  createdAt: string; updatedAt: string;
  // Optional people and classification fields, set from dropdown options.
  employee?: string; employeeRole?: string; department?: string; priority?: string;
  leadSource?: string; service?: string; followUpType?: string; outcome?: string;
  paymentStatus?: string; paymentMethod?: string; email?: string; currency?: string; phone?: string; deletedAt?: string; customFields?: Record<string, string>;
};
export type AuditEntry = { id: string; at: string; actor: string; action: string; module: string; detail: string };
export type AutomationRule = { id: string; name: string; module: string; status: string; action: "notification" | "task"; active: boolean };

export const STATUSES = ["New", "In progress", "Qualified", "Quoted", "Confirmed", "Completed", "Won", "Lost", "Cancelled", "Open", "Resolved", "Present", "Absent", "On leave", "Active", "Paused", "Unanswered", "Follow-up due"];
export const RECORDS_KEY = "faa-records-v2";
export const AUDIT_KEY = "faa-audit-v2";
export const RULES_KEY = "faa-rules-v2";
export const READ_KEY = "faa-notifications-read-v2";
export const OPTIONS_KEY = "faa-custom-options-v1";

// Employee assignment is available in every people module. Super Admin is
// the top role, GM (General Manager) second, per owner order 26 Dec 2026.
export const EMPLOYEE_ASSIGN_MODULES = ["calling", "leads", "whatsapp", "sales", "bookings", "customers", "hr"];
export const EMPLOYEE_ROLES = ["Super Admin", "GM (General Manager)", "CEO", "Admin", "Manager", "Branch Manager", "Department Head", "Team Lead", "Sales Executive", "Calling Agent", "Support", "Operations", "Finance", "HR", "Marketing", "Viewer", "Other"];

// Rich preset dropdown options. Every select also offers inline
// "Add new option": custom values persist browser-local and are reused
// everywhere that option set appears. Branch has no presets because branch
// names are owner-confirmed facts, never invented here.
export const OPTION_SETS: Record<string, string[]> = {
  employeeRole: EMPLOYEE_ROLES,
  branch: ["All Branches"],
  department: ["Sales", "Calling", "Marketing", "Operations", "Finance", "HR", "Support", "Management", "Visa", "Umrah", "Flights", "Tours", "Other"],
  priority: ["Low", "Normal", "High", "Urgent"],
  leadSource: ["Meta Ads", "Google Ads", "WhatsApp", "Website Form", "Walk-in", "Referral", "Cold Calling", "Facebook", "Instagram", "TikTok", "YouTube", "Other"],
  service: ["Flight", "Visa", "Umrah", "Tour", "Hotel", "Insurance", "Other"],
  followUpType: ["Call", "WhatsApp Message", "Email", "Meeting", "Office Visit", "Quotation", "Payment Reminder", "Document Collection", "Other"],
  outcome: ["Connected", "Unanswered", "Busy", "Switched Off", "Wrong Number", "Interested", "Not Interested", "Callback Requested", "Qualified", "Booked", "Do Not Call", "Other"],
  paymentStatus: ["Unpaid", "Partially Paid", "Paid", "Refunded", "On Hold", "Waived"],
  paymentMethod: ["Cash", "Bank Transfer", "Card", "Easypaisa", "JazzCash", "Cheque", "Online", "Other"],
  bookingStatus: ["New", "Quoted", "Confirmed", "Completed", "Cancelled", "Refunded", "On Hold", "Documents Pending", "Visa Applied", "Visa Approved", "Visa Rejected"],
  attendance: ["Present", "Absent", "On leave", "Late", "Half Day", "Work From Home", "Weekly Off"],
  leaveType: ["Annual Leave", "Sick Leave", "Casual Leave", "Emergency Leave", "Unpaid Leave", "Maternity Leave", "Paternity Leave", "Other"],
  status: [],
  currency: ["PKR", "USD", "GBP", "EUR", "AED", "SAR", "QAR", "KWD"],
  connectionMethod: ["Official WhatsApp Business Platform API", "WhatsApp Business app link"],
};
export type CustomOptions = Record<string, string[]>;
export function mergeOptions(presets: string[], custom: string[] | undefined): string[] {
  const seen = new Set<string>(); const out: string[] = [];
  for (const v of [...presets, ...(custom ?? [])]) {
    const key = v.trim().toLowerCase();
    if (key && !seen.has(key)) { seen.add(key); out.push(v.trim()); }
  }
  return out;
}
export function addCustomOption(custom: CustomOptions, setKey: string, value: string): { custom: CustomOptions; value: string; added: boolean } {
  const clean = value.trim().replace(/\s+/g, " ");
  if (clean.length < 2) return { custom, value: clean, added: false };
  const existing = mergeOptions(OPTION_SETS[setKey] ?? [], custom[setKey]);
  const match = existing.find((v) => v.toLowerCase() === clean.toLowerCase());
  if (match) return { custom, value: match, added: false };
  return { custom: { ...custom, [setKey]: [...(custom[setKey] ?? []), clean] }, value: clean, added: true };
}

export type EmployeeOption = { id: string; name: string; role: string; branch: string; department: string };
export function employeesFromRecords(records: LocalRecord[]): EmployeeOption[] {
  return records.filter((r) => r.module === "employees" && !r.deletedAt).map((r) => ({
    id: r.id, name: r.title, role: r.employeeRole || "Other", branch: r.branch || "", department: r.department || "",
  })).sort((a, b) => a.name.localeCompare(b.name));
}
export function validateEmployee(input: { name: string; role: string }): Record<string, string> {
  const errors: Record<string, string> = {};
  if (input.name.trim().length < 2) errors.name = "Employee name needs at least 2 characters.";
  if (!input.role.trim()) errors.role = "Select a role, for example Super Admin or GM (General Manager).";
  return errors;
}
export function createEmployeeRecord(input: { name: string; role: string; branch?: string; department?: string; email?: string }, id: string, now: string): LocalRecord {
  const name = input.name.trim();
  return {
    id, module: "employees", title: name,
    detail: `${name}, ${input.role}${input.department ? `, ${input.department}` : ""}${input.branch ? `, ${input.branch}` : ""}. Local workspace employee record, not connected HR data.`,
    status: "Active", owner: name, branch: input.branch ?? "", value: null,
    createdAt: now, updatedAt: now,
    employee: name, employeeRole: input.role, department: input.department ?? "", email: input.email ?? "",
  };
}

export function validateRecord(input: { title: string; detail: string; value: string }): Record<string, string> {
  const errors: Record<string, string> = {};
  if (input.title.trim().length < 3) errors.title = "Title needs at least 3 characters.";
  if (input.detail.trim().length < 5) errors.detail = "Detail needs at least 5 characters.";
  if (/password|secret|token|api key/i.test(input.title + input.detail)) errors.detail = "Never enter secrets here. Use environment variables.";
  if (input.value.trim() !== "" && Number.isNaN(Number(input.value))) errors.value = "Value must be a number, or leave it empty.";
  return errors;
}

export function filterRecords(records: LocalRecord[], query: string, status: string, sort: string, employee = "All employees"): LocalRecord[] {
  records = records.filter((r) => !r.deletedAt);
  const q = query.trim().toLowerCase();
  const filtered = records.filter((r) =>
    (status === "All statuses" || r.status === status) &&
    (employee === "All employees" || (r.employee || r.owner) === employee) &&
    (!q || `${r.title} ${r.detail} ${r.owner} ${r.branch} ${r.status} ${r.employee ?? ""} ${r.employeeRole ?? ""} ${r.department ?? ""} ${r.priority ?? ""} ${r.leadSource ?? ""} ${r.service ?? ""} ${r.followUpType ?? ""} ${r.outcome ?? ""} ${r.paymentStatus ?? ""} ${r.paymentMethod ?? ""}`.toLowerCase().includes(q)));
  const sorted = [...filtered];
  if (sort === "oldest") sorted.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  else if (sort === "title") sorted.sort((a, b) => a.title.localeCompare(b.title));
  else if (sort === "value-desc") sorted.sort((a, b) => (b.value ?? -Infinity) - (a.value ?? -Infinity));
  else if (sort === "value-asc") sorted.sort((a, b) => (a.value ?? Infinity) - (b.value ?? Infinity));
  else sorted.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  return sorted;
}

export function paginate<T>(items: T[], page: number, pageSize: number): { pageItems: T[]; pages: number; page: number } {
  const pages = Math.max(1, Math.ceil(items.length / pageSize));
  const safe = Math.min(Math.max(1, page), pages);
  return { pageItems: items.slice((safe - 1) * pageSize, safe * pageSize), pages, page: safe };
}

const CSV_FIELDS = ["id", "module", "title", "detail", "status", "owner", "branch", "value", "employee", "employeeRole", "department", "priority", "leadSource", "service", "followUpType", "outcome", "paymentStatus", "paymentMethod", "email", "currency", "phone", "createdAt", "updatedAt"] as const;
function csvCell(v: string): string { return /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v; }
export function recordsToCsv(records: LocalRecord[]): string {
  const lines = [CSV_FIELDS.join(",")];
  for (const r of records) lines.push(CSV_FIELDS.map((f) => csvCell(String(r[f] ?? ""))).join(","));
  return lines.join("\n");
}
export function parseCsv(text: string): Record<string, string>[] {
  const rows: string[][] = []; let row: string[] = []; let cell = ""; let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) { if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') quoted = false; else cell += c; }
    else if (c === '"') quoted = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n") { row.push(cell); rows.push(row); row = []; cell = ""; }
    else if (c !== "\r") cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  const [header, ...body] = rows.filter((r) => r.some((c) => c.trim()));
  if (!header) return [];
  return body.map((r) => Object.fromEntries(header.map((h, i) => [h.trim(), (r[i] ?? "").trim()])));
}
export function importRecords(text: string, format: "csv" | "json", fallbackModule: string, now: string): { records: LocalRecord[]; skipped: number } {
  let raw: Record<string, unknown>[] = [];
  if (format === "json") { const parsed = JSON.parse(text); raw = Array.isArray(parsed) ? parsed : []; }
  else raw = parseCsv(text);
  const records: LocalRecord[] = []; let skipped = 0;
  for (const item of raw) {
    const title = String(item.title ?? "").trim(); const detail = String(item.detail ?? "").trim();
    if (title.length < 3 || detail.length < 5) { skipped++; continue; }
    const valueRaw = item.value === "" || item.value == null ? null : Number(item.value);
    records.push({
      id: String(item.id || `${Date.now()}-${records.length}`),
      module: String(item.module || fallbackModule), title, detail,
      status: String(item.status || "New"),
      owner: String(item.owner ?? ""), branch: String(item.branch ?? ""),
      value: valueRaw != null && Number.isNaN(valueRaw) ? null : valueRaw,
      employee: String(item.employee ?? ""), employeeRole: String(item.employeeRole ?? ""),
      department: String(item.department ?? ""), priority: String(item.priority ?? ""),
      leadSource: String(item.leadSource ?? ""), service: String(item.service ?? ""),
      followUpType: String(item.followUpType ?? ""), outcome: String(item.outcome ?? ""),
      paymentStatus: String(item.paymentStatus ?? ""), paymentMethod: String(item.paymentMethod ?? ""),
      email: String(item.email ?? ""), currency: String(item.currency ?? ""), phone: String(item.phone ?? ""),
      createdAt: String(item.createdAt || now), updatedAt: now,
    });
  }
  return { records, skipped };
}

export type KpiSummary = { total: number; byStatus: Record<string, number>; valueSum: number; valueCount: number; byModule: Record<string, number> };
export function computeKpis(records: LocalRecord[]): KpiSummary {
  records = records.filter((r) => !r.deletedAt);
  const byStatus: Record<string, number> = {}; const byModule: Record<string, number> = {};
  let valueSum = 0; let valueCount = 0;
  for (const r of records) {
    byStatus[r.status] = (byStatus[r.status] ?? 0) + 1;
    byModule[r.module] = (byModule[r.module] ?? 0) + 1;
    if (r.value != null) { valueSum += r.value; valueCount++; }
  }
  return { total: records.length, byStatus, valueSum, valueCount, byModule };
}
export function rate(numerator: number, denominator: number): string {
  if (!denominator) return "Data unavailable (no entered records in denominator)";
  return `${((numerator / denominator) * 100).toFixed(1)}% (${numerator}/${denominator} entered records)`;
}

export function generateReport(reportType: string, records: LocalRecord[], generatedAt: string): string {
  const k = computeKpis(records);
  const lines = [
    `FAA AI Command Center report: ${reportType}`,
    `Generated: ${generatedAt}`,
    "Source: records entered in this browser (local workspace data). Connected company sources: Not connected, so external company data is unavailable and excluded, never estimated.",
    `Records analyzed: ${k.total}`,
    `Records with a numeric value: ${k.valueCount}. Sum of entered values: ${k.valueCount ? k.valueSum : "Data unavailable"}.`,
    "",
    "By status:",
    ...(Object.entries(k.byStatus).length ? Object.entries(k.byStatus).map(([s, n]) => `- ${s}: ${n}`) : ["- No entered records yet."]),
    "",
    "By module:",
    ...(Object.entries(k.byModule).length ? Object.entries(k.byModule).map(([m, n]) => `- ${m}: ${n}`) : ["- No entered records yet."]),
    "",
    "Missing sources: PostgreSQL database, Meta Ads, Google Ads, WhatsApp Business Platform, telephony, finance records. Connect them in Settings to include real company data.",
  ];
  return lines.join("\n");
}

export function deriveNotifications(records: LocalRecord[], readIds: string[]): { id: string; text: string; module: string; priority: string }[] {
  const out: { id: string; text: string; module: string; priority: string }[] = [];
  for (const r of records.filter((x) => !x.deletedAt)) {
    if (["Unanswered", "Follow-up due", "New", "Open"].includes(r.status)) {
      const id = `notif-${r.id}-${r.status}`;
      if (!readIds.includes(id)) out.push({ id, text: `${r.title} is ${r.status}${r.owner ? ` (owner: ${r.owner})` : ""}`, module: r.module, priority: r.status === "Unanswered" ? "High" : "Normal" });
    }
  }
  return out;
}

export function runAutomation(rules: AutomationRule[], records: LocalRecord[]): { rule: string; matched: number; created: { title: string; module: string }[] }[] {
  return rules.filter((r) => r.active).map((rule) => {
    const matched = records.filter((rec) => rec.module === rule.module && rec.status === rule.status);
    return {
      rule: rule.name, matched: matched.length,
      created: matched.map((rec) => ({
        title: rule.action === "task" ? `Follow-up task: ${rec.title}` : `Alert: ${rec.title} is ${rec.status}`,
        module: rule.action === "task" ? "notifications" : "notifications",
      })),
    };
  });
}

export function globalSearch(records: LocalRecord[], query: string): LocalRecord[] {
  return filterRecords(records, query, "All statuses", "newest");
}

export function assistantLocalAnswer(moduleSlug: string | null, moduleName: string, records: LocalRecord[]): string | null {
  const active = records.filter((r) => !r.deletedAt);
  const scoped = moduleSlug ? active.filter((r) => r.module === moduleSlug) : active;
  if (!scoped.length) return null;
  const k = computeKpis(scoped);
  const statusText = Object.entries(k.byStatus).map(([s, n]) => `${s}: ${n}`).join(", ");
  const salesNote = moduleSlug === "sales" ? (() => { const t = computeSalesTotals(records); return ` Sales totals entered records se: total ${t.totalSales}, received ${t.received}, pending ${t.pending}, refund ${t.refunded}, count ${t.count}, average ${t.average ?? "Data unavailable"}.`; })() : "";
  return `Local workspace data se jawab (is browser mein entered records, connected company data nahi): ${moduleName} mein ${k.total} entered records hain. Status breakdown: ${statusText}. ${k.valueCount ? `Entered values ka total ${k.valueSum} hai (${k.valueCount} records).` : "Kisi record mein numeric value entered nahi."} Connected sources (database, ads, WhatsApp, telephony) abhi Not connected hain, is liye asal company figures unavailable hain, invent nahi kiye gaye.${salesNote}`;
}

export function loadJson<T>(key: string, fallback: T): T {
  try { const raw = localStorage.getItem(key); return raw ? (JSON.parse(raw) as T) : fallback; } catch { return fallback; }
}
export function saveJson(key: string, value: unknown): void {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage full or blocked: UI keeps in-memory state */ }
}
export function migrateDrafts(existing: LocalRecord[]): LocalRecord[] {
  const out = [...existing]; const seen = new Set(existing.map((r) => r.id));
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key?.startsWith("faa-drafts-")) continue;
      const module = key.replace("faa-drafts-", "");
      const drafts = JSON.parse(localStorage.getItem(key) ?? "[]") as { id: string; title: string; detail: string; createdAt: string }[];
      for (const d of drafts) {
        if (seen.has(d.id)) continue;
        out.push({ id: d.id, module, title: d.title, detail: d.detail, status: "New", owner: "", branch: "", value: null, createdAt: d.createdAt, updatedAt: d.createdAt });
      }
    }
  } catch { /* ignore */ }
  return out;
}
export function downloadFile(name: string, content: string, type: string): void {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement("a"); a.href = url; a.download = name; a.click();
  URL.revokeObjectURL(url);
}

// Sales complete data view totals, calculated only from entered records.
export type SalesTotals = { count: number; totalSales: number; received: number; pending: number; refunded: number; average: number | null; byCurrency: Record<string, number> };
export function computeSalesTotals(records: LocalRecord[]): SalesTotals {
  const sales = records.filter((r) => r.module === "sales" && !r.deletedAt);
  let totalSales = 0, received = 0, pending = 0, refunded = 0;
  const byCurrency: Record<string, number> = {};
  for (const r of sales) {
    const v = r.value ?? 0;
    totalSales += v;
    if (r.paymentStatus === "Paid") received += v;
    else if (r.paymentStatus === "Refunded") refunded += v;
    else if (r.paymentStatus === "Unpaid" || r.paymentStatus === "Partially Paid" || r.paymentStatus === "On Hold") pending += v;
    const cur = r.currency || "PKR";
    byCurrency[cur] = (byCurrency[cur] ?? 0) + v;
  }
  return { count: sales.length, totalSales, received, pending, refunded, average: sales.length ? totalSales / sales.length : null, byCurrency };
}

// WhatsApp connection setup. The access token is stored only in this
// browser, never exported, never written to audit, never sent anywhere by
// this app. Status is honest: Setup saved is not Connected. Connected
// requires real Meta validation with server credentials.
export const WHATSAPP_KEY = "faa-whatsapp-connection-v1";
export type WhatsAppConnection = {
  number: string; displayName: string; branch: string; employee: string; employeeRole: string;
  method: string; phoneNumberId: string; wabaId: string; accessToken: string; verifyToken: string; savedAt: string;
};
export function whatsappStatus(conn: WhatsAppConnection | null, metaValidated = false): "Not connected" | "Setup saved" | "Connected" {
  if (!conn) return "Not connected";
  return metaValidated ? "Connected" : "Setup saved";
}
export function exportableWhatsAppConnection(conn: WhatsAppConnection | null): Omit<WhatsAppConnection, "accessToken" | "verifyToken"> | null {
  if (!conn) return null;
  const { accessToken: _a, verifyToken: _v, ...safe } = conn;
  return safe;
}
export function validateWhatsAppConnection(input: { number: string; displayName: string; method: string }): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!/^\+\d{8,15}$/.test(input.number.replace(/[\s-]/g, ""))) errors.number = "Business number country code ke saath likhein, maslan +923001234567.";
  if (input.displayName.trim().length < 2) errors.displayName = "Display name likhein.";
  if (!input.method.trim()) errors.method = "Connection method select karein.";
  return errors;
}

// Remove / restore / trash. Soft-remove hides records from dropdowns,
// filters, totals, dashboard, reports and assistant. The last Super Admin
// can never be removed.
export const isActiveRecord = (r: LocalRecord) => !r.deletedAt;
export function activeRecords(records: LocalRecord[]): LocalRecord[] { return records.filter(isActiveRecord); }
export function trashedRecords(records: LocalRecord[]): LocalRecord[] { return records.filter((r) => r.deletedAt); }
export function superAdminCount(records: LocalRecord[]): number {
  return records.filter((r) => r.module === "employees" && !r.deletedAt && r.employeeRole === "Super Admin").length;
}
export function removeRecords(records: LocalRecord[], ids: string[], now: string): { records: LocalRecord[]; removed: string[]; blocked: string[] } {
  const removed: string[] = []; const blocked: string[] = [];
  let admins = superAdminCount(records);
  const next = records.map((r) => {
    if (!ids.includes(r.id) || r.deletedAt) return r;
    if (r.module === "employees" && r.employeeRole === "Super Admin" && admins <= 1) { blocked.push(r.title); return r; }
    if (r.module === "employees" && r.employeeRole === "Super Admin") admins--;
    removed.push(r.id);
    return { ...r, deletedAt: now, updatedAt: now };
  });
  return { records: next, removed, blocked };
}
export function restoreRecords(records: LocalRecord[], ids: string[], now: string): LocalRecord[] {
  return records.map((r) => ids.includes(r.id) ? { ...r, deletedAt: undefined, updatedAt: now } : r);
}
export function permanentDelete(records: LocalRecord[], ids: string[]): LocalRecord[] {
  return records.filter((r) => !(ids.includes(r.id) && r.deletedAt));
}
export function findDuplicate(records: LocalRecord[], module: string, phone: string, email: string, excludeId?: string): LocalRecord | null {
  const p = phone.replace(/[^\d+]/g, ""); const e = email.trim().toLowerCase();
  if (!p && !e) return null;
  return records.find((r) => !r.deletedAt && r.module === module && r.id !== excludeId &&
    ((p && (r.phone ?? "").replace(/[^\d+]/g, "") === p) || (e && (r.email ?? "").trim().toLowerCase() === e))) ?? null;
}
// Generic per-module data totals for the complete data view in all modules.
export function moduleTotals(records: LocalRecord[], module: string) {
  const mine = records.filter((r) => r.module === module && !r.deletedAt);
  const k = computeKpis(mine);
  return { ...k, average: k.valueCount ? k.valueSum / k.valueCount : null,
    employees: new Set(mine.map((r) => r.employee || r.owner).filter(Boolean)).size,
    branches: new Set(mine.map((r) => r.branch).filter(Boolean)).size };
}
export function dateInRange(iso: string, from: string, to: string): boolean {
  const d = iso.slice(0, 10);
  return (!from || d >= from) && (!to || d <= to);
}

// Governed aggregates for AI analysis. Counts and totals only, no phone,
// email, tokens or secrets ever leave the browser in this summary.
export function buildAnalysisSummary(records: LocalRecord[]) {
  const active = activeRecords(records);
  const k = computeKpis(active);
  const top = (pick: (r: LocalRecord) => string) => {
    const counts: Record<string, number> = {};
    for (const r of active) { const v = pick(r); if (v) counts[v] = (counts[v] ?? 0) + 1; }
    return Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([name, count]) => ({ name, count }));
  };
  const byDay: Record<string, number> = {};
  for (const r of active) byDay[r.createdAt.slice(0, 10)] = (byDay[r.createdAt.slice(0, 10)] ?? 0) + 1;
  return {
    recordsAnalyzed: active.length,
    byModule: k.byModule, byStatus: k.byStatus,
    valueSum: k.valueSum, valueCount: k.valueCount,
    sales: computeSalesTotals(active),
    topEmployees: top((r) => r.employee || r.owner),
    topBranches: top((r) => r.branch),
    topServices: top((r) => r.service ?? ""),
    pending: active.filter((r) => ["New", "Open", "Follow-up due"].includes(r.status)).length,
    unanswered: active.filter((r) => r.status === "Unanswered").length,
    trendByDay: Object.entries(byDay).sort().slice(-14).map(([day, count]) => ({ day, count })),
    missingSources: ["PostgreSQL database", "Meta Ads", "Google Ads", "WhatsApp Business Platform", "Telephony", "Finance records"],
    source: "Records entered in this browser (local workspace data). Connected company sources are Not connected.",
  };
}
