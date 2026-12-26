import { describe, expect, it } from "vitest";
import {
  adSummary, costPerLead, ctr, formatKpi, grossProfit, leadFunnel, leadLeakage, receivables, roas, totalRevenue,
  type BookingRecord, type LeadRecord,
} from "@/lib/kpi";
import { parseIntent, answerFor } from "@/lib/intent";

// Synthetic fixtures exist only to verify calculation logic. They are never
// rendered on the site and are not company performance.
const bookings: BookingRecord[] = [
  { id: "b1", status: "confirmed", revenue: 100000, supplierCost: 80000, collected: 60000 },
  { id: "b2", status: "completed", revenue: 50000, supplierCost: 30000, collected: 50000 },
  { id: "b3", status: "quoted", revenue: 999999, supplierCost: 1, collected: 0 },
  { id: "b4", status: "cancelled", revenue: 70000, supplierCost: 10000, collected: 0 },
];
const leads: LeadRecord[] = [
  { id: "l1", status: "generated", source: "meta", createdAt: "2026-12-26" },
  { id: "l2", status: "qualified", source: "meta", createdAt: "2026-12-26" },
  { id: "l3", status: "handed_over", source: "google", createdAt: "2026-12-26" },
  { id: "l4", status: "booked", source: "whatsapp", createdAt: "2026-12-26" },
  { id: "l5", status: "lost", source: "meta", createdAt: "2026-12-26" },
];

describe("governed KPI layer", () => {
  it("gross profit is revenue minus supplier cost, excluding quoted and cancelled", () => {
    expect(grossProfit(bookings)).toBe(40000);
  });
  it("revenue counts confirmed and completed only, quotation stays separate", () => {
    expect(totalRevenue(bookings)).toBe(150000);
  });
  it("receivables are uncollected confirmed revenue", () => {
    expect(receivables(bookings)).toBe(40000);
  });
  it("missing data returns null, rendered as Data unavailable, never zero", () => {
    expect(grossProfit([])).toBeNull();
    expect(formatKpi(null)).toBe("Data unavailable");
    expect(ctr(5, 0)).toBeNull();
    expect(costPerLead(1000, 0)).toBeNull();
    expect(roas(1000, 0)).toBeNull();
  });
  it("ad summary calculates CTR, CPC, CPM and CPL from one layer", () => {
    const s = adSummary([{ spend: 10000, impressions: 100000, clicks: 2000, leads: 50 }]);
    expect(s?.ctr).toBeCloseTo(0.02);
    expect(s?.cpc).toBe(5);
    expect(s?.cpm).toBe(100);
    expect(s?.cpl).toBe(200);
    expect(adSummary([])).toBeNull();
  });
  it("lead funnel and leakage follow the lifecycle", () => {
    const f = leadFunnel(leads);
    expect(f.generated).toBe(5);
    expect(f.qualified).toBe(3);
    expect(f.booked).toBe(1);
    expect(leadLeakage(leads).map((l) => l.id)).toEqual(["l2", "l3"]);
  });
});

describe("assistant intent parser, English and Roman Urdu", () => {
  it("maps Roman Urdu finance command to Finance with missing integration named", () => {
    const intent = parseIntent("Finance aur munafa batao");
    expect(intent.module).toBe("Finance");
    expect(answerFor(intent)).toContain("Data unavailable from the connected source");
  });
  it("maps marketing command and detects period", () => {
    const intent = parseIntent("Is mahinay ki marketing performance dikhao");
    expect(intent.module).toBe("Marketing Intelligence");
    expect(intent.period).toBe("This month");
  });
  it("keeps follow-up context", () => {
    const first = parseIntent("Leads ki report do");
    const second = parseIntent("aur branch wise?", first);
    expect(second.module).toBe("Lead Management");
    expect(second.followUp).toBe(true);
  });
});
