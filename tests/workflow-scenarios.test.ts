import { describe, expect, it } from "vitest";
import { leadFunnel, leadLeakage, grossProfit, netProfit, targetScore, customerAcquisitionCost, type LeadRecord, type BookingRecord } from "@/lib/kpi";
import { assistantAnswer } from "@/lib/server/ai-tools";
import { MODULES } from "@/lib/modules";

// The 13 named scenarios from the Master Development Prompt, exercised
// against governed logic with isolated synthetic fixtures. Fixtures live in
// tests only and are never rendered as company performance.
const leads: LeadRecord[] = [
  { id: "l1", status: "generated", source: "meta", createdAt: "2026-12-26" },
  { id: "l2", status: "assigned", source: "whatsapp", createdAt: "2026-12-26" },
  { id: "l3", status: "qualified", source: "meta", createdAt: "2026-12-26" },
  { id: "l4", status: "handed_over", source: "google", createdAt: "2026-12-26" },
  { id: "l5", status: "booked", source: "whatsapp", createdAt: "2026-12-26" },
];
const bookings: BookingRecord[] = [
  { id: "b1", status: "confirmed", revenue: 200000, supplierCost: 150000, collected: 200000 },
];

describe("13 workflow scenarios, governed logic", () => {
  it("1 to 5: lead arrives, WhatsApp lead, assignment, handover, follow-up leakage", () => {
    const funnel = leadFunnel(leads);
    expect(funnel.generated).toBe(5);
    expect(funnel.handedOver).toBe(2);
    expect(leadLeakage(leads).map((l) => l.id)).toEqual(["l3", "l4"]);
  });
  it("6 and 7: booking confirmed and payment recorded drive profit", () => {
    expect(grossProfit(bookings)).toBe(50000);
    expect(netProfit(bookings, 10000, 5000, 2000)).toBe(33000);
    expect(netProfit(bookings, null, 5000, 2000)).toBeNull();
  });
  it("8 and 9: CEO report and employee comparison stay honest without data", () => {
    expect(assistantAnswer("Give me today's complete company report").answer).toContain("invent nahi karunga");
    expect(targetScore([{ achieved: 80, target: 100, weight: 1 }])).toBe(80);
    expect(targetScore([{ achieved: null, target: 100, weight: 1 }])).toBeNull();
  });
  it("10: unanswered WhatsApp detection is a governed report, not a guess", () => {
    const result = assistantAnswer("Show me all unanswered WhatsApp inquiries");
    expect(result.intent.module).toBe("WhatsApp Command Center");
    expect(result.reportCard.recordsAnalyzed).toBeNull();
  });
  it("11 to 13: action proposal, approval gate, audit result recorded as blocked", () => {
    const result = assistantAnswer("Assign karo all unassigned leads to sales");
    expect(result.actionProposal?.approvalLevel).toBe("medium");
    expect(result.audit.result).toBe("blocked_not_connected");
  });
  it("consistent figures: CAC and module count", () => {
    expect(customerAcquisitionCost(10000, 4)).toBe(2500);
    expect(customerAcquisitionCost(10000, 0)).toBeNull();
    // 21 module routes plus dashboard plus assistant equals 23 modules.
    expect(MODULES.length + 2).toBe(23);
    expect(new Set(MODULES.map((m) => m.slug)).size).toBe(MODULES.length);
  });
});
