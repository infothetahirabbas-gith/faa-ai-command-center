// Fully working credential-free layer. Records entered in this browser are
// real user-entered records stored durably in localStorage, always labelled
// local workspace data, never company data from connected sources. Every
// calculation below runs only over records the user actually entered.
export type LocalRecord = {
  id: string; module: string; title: string; detail: string; status: string;
  owner: string; branch: string; value: number | null;
  createdAt: string; updatedAt: string;
};
export type AuditEntry = { id: string; at: string; actor: string; action: string; module: string; detail: string };
export type AutomationRule = { id: string; name: string; module: string; status: string; action: "notification" | "task"; active: boolean };

export const STATUSES = ["New", "In progress", "Qualified", "Quoted", "Confirmed", "Completed", "Won", "Lost", "Cancelled", "Open", "Resolved", "Present", "Absent", "On leave", "Active", "Paused", "Unanswered", "Follow-up due"];
export const RECORDS_KEY = "faa-records-v2";
export const AUDIT_KEY = "faa-audit-v2";
export const RULES_KEY = "faa-rules-v2";
export const READ_KEY = "faa-notifications-read-v2";

export function validateRecord(input: { title: string; detail: string; value: string }): Record<string, string> {
  const errors: Record<string, string> = {};
  if (input.title.trim().length < 3) errors.title = "Title needs at least 3 characters.";
  if (input.detail.trim().length < 5) errors.detail = "Detail needs at least 5 characters.";
  if (/password|secret|token|api key/i.test(input.title + input.detail)) errors.detail = "Never enter secrets here. Use environment variables.";
  if (input.value.trim() !== "" && Number.isNaN(Number(input.value))) errors.value = "Value must be a number, or leave it empty.";
  return errors;
}

export function filterRecords(records: LocalRecord[], query: string, status: string, sort: string): LocalRecord[] {
  const q = query.trim().toLowerCase();
  const filtered = records.filter((r) =>
    (status === "All statuses" || r.status === status) &&
    (!q || `${r.title} ${r.detail} ${r.owner} ${r.branch} ${r.status}`.toLowerCase().includes(q)));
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

const CSV_FIELDS = ["id", "module", "title", "detail", "status", "owner", "branch", "value", "createdAt", "updatedAt"] as const;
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
      status: STATUSES.includes(String(item.status)) ? String(item.status) : "New",
      owner: String(item.owner ?? ""), branch: String(item.branch ?? ""),
      value: valueRaw != null && Number.isNaN(valueRaw) ? null : valueRaw,
      createdAt: String(item.createdAt || now), updatedAt: now,
    });
  }
  return { records, skipped };
}

export type KpiSummary = { total: number; byStatus: Record<string, number>; valueSum: number; valueCount: number; byModule: Record<string, number> };
export function computeKpis(records: LocalRecord[]): KpiSummary {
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
  for (const r of records) {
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
  const scoped = moduleSlug ? records.filter((r) => r.module === moduleSlug) : records;
  if (!scoped.length) return null;
  const k = computeKpis(scoped);
  const statusText = Object.entries(k.byStatus).map(([s, n]) => `${s}: ${n}`).join(", ");
  return `Local workspace data se jawab (is browser mein entered records, connected company data nahi): ${moduleName} mein ${k.total} entered records hain. Status breakdown: ${statusText}. ${k.valueCount ? `Entered values ka total ${k.valueSum} hai (${k.valueCount} records).` : "Kisi record mein numeric value entered nahi."} Connected sources (database, ads, WhatsApp, telephony) abhi Not connected hain, is liye asal company figures unavailable hain, invent nahi kiye gaye.`;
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
