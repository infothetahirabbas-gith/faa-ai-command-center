import { describe, expect, it } from "vitest";
import { assistantLocalAnswer, computeKpis, deriveNotifications, filterRecords, generateReport, globalSearch, importRecords, paginate, recordsToCsv, runAutomation, validateRecord, type LocalRecord } from "@/lib/local";

const rec = (id: string, module: string, status: string, value: number | null = null): LocalRecord => ({
  id, module, title: `Record ${id}`, detail: "Entered detail", status, owner: "Ali", branch: "Main", value,
  createdAt: `2026-12-26T0${id}:00:00Z`, updatedAt: `2026-12-26T0${id}:00:00Z`,
});
const records = [rec("1", "leads", "New", 100), rec("2", "leads", "Qualified", 200), rec("3", "sales", "Won", 300), rec("4", "whatsapp", "Unanswered")];

describe("fully working local layer", () => {
  it("validates records and rejects secrets", () => {
    expect(validateRecord({ title: "Good title", detail: "Good detail", value: "10" })).toEqual({});
    expect(validateRecord({ title: "x", detail: "api key here", value: "abc" }).detail).toContain("secrets");
  });
  it("searches, filters, sorts and paginates", () => {
    expect(filterRecords(records, "ali", "All statuses", "newest")).toHaveLength(4);
    expect(filterRecords(records, "", "New", "newest")).toHaveLength(1);
    expect(filterRecords(records, "", "All statuses", "value-desc")[0].value).toBe(300);
    expect(paginate(records, 2, 3).pageItems).toHaveLength(1);
  });
  it("exports CSV and imports it back", () => {
    const csv = recordsToCsv(records);
    const back = importRecords(csv, "csv", "leads", "2026-12-26T12:00:00Z");
    expect(back.records).toHaveLength(4);
    expect(back.skipped).toBe(0);
  });
  it("imports JSON and skips invalid rows", () => {
    const out = importRecords(JSON.stringify([{ title: "Valid record", detail: "Valid detail", status: "New" }, { title: "x" }]), "json", "leads", "2026-12-26T12:00:00Z");
    expect(out.records).toHaveLength(1);
    expect(out.skipped).toBe(1);
  });
  it("calculates KPIs only from entered records", () => {
    const k = computeKpis(records);
    expect(k.total).toBe(4); expect(k.valueSum).toBe(600); expect(k.byModule.leads).toBe(2);
  });
  it("generates an honest report naming missing sources", () => {
    const report = generateReport("Executive summary", records, "today");
    expect(report).toContain("Records analyzed: 4");
    expect(report).toContain("Not connected");
  });
  it("derives notifications and respects read state", () => {
    const notes = deriveNotifications(records, []);
    expect(notes.length).toBeGreaterThanOrEqual(2);
    expect(deriveNotifications(records, notes.map((n) => n.id))).toHaveLength(0);
  });
  it("executes automation rules on entered records", () => {
    const out = runAutomation([{ id: "r1", name: "New lead task", module: "leads", status: "New", action: "task", active: true }], records);
    expect(out[0].matched).toBe(1);
    expect(out[0].created[0].title).toContain("Follow-up task");
  });
  it("global search and assistant answer from entered records", () => {
    expect(globalSearch(records, "record 3")).toHaveLength(1);
    expect(assistantLocalAnswer("leads", "Lead Management", records)).toContain("2 entered records");
    expect(assistantLocalAnswer("finance", "Finance", records)).toBeNull();
  });
});
