import { describe, expect, it } from "vitest";
import * as P from "@/lib/performance";

const ev: P.Evidence[] = [
  { id: "r1", employee: "Ahmed", module: "leads", title: "Lead A", status: "Completed", date: "2026-12-26" },
  { id: "r2", employee: "Ahmed", module: "calling", title: "Call B", status: "Completed", date: "2026-12-26" },
  { id: "r3", employee: "Sara", module: "sales", title: "Sale C", status: "Won", date: "2026-12-26" },
];
const report = (over: Partial<P.ClosingReport> = {}): P.ClosingReport => ({
  id: "cr1", employee: "Ahmed", employeeId: "E1", department: "Sales", designation: "Sales Executive", manager: "GM",
  date: "2026-12-26", shift: "Day", assigned: 10, completed: 8, partial: 1, notCompleted: 1, leads: 5, customersContacted: 5,
  calls: 10, whatsapp: 4, emails: 2, followups: 6, bookings: 2, revenue: 50000, complaintsResolved: 1, meetings: 1, achievements: "",
  pendingWhat: "1 follow-up", pendingWhy: "customer busy", pendingNext: "call tomorrow", pendingOwner: "Ahmed", pendingDue: "2026-12-27",
  selfAchieved: "bookings", selfWell: "follow-ups", selfWrong: "", selfDifficulty: "", selfImprove: "", selfNeed: "", tomorrowPriority: "pending follow-up",
  claims: [{ id: "c1", title: "2 tasks complete", claimedCount: 2, evidenceRefs: ["r1", "r2"], claimedAt: "2026-12-26T18:00:00Z" }],
  submittedAt: "2026-12-26T18:00:00Z", critical: false, ...over,
});

describe("Employee Performance acceptance 1-12", () => {
  it("1 daily sign-off reaches CEO filters", () => {
    expect(P.filterReports([report()], ev, { employee: "Ahmed", department: "Sales" })).toHaveLength(1);
    expect(P.perfNotifications([report()], ev, ["Ahmed"], "2026-12-26").some((n) => n.audience === "CEO")).toBe(true);
  });
  it("2 AI verification distinguishes evidence and no evidence", () => {
    expect(P.verifyReport(report(), ev)[0].status).toBe("Verified Complete");
    const noEv = report({ claims: [{ id: "c2", title: "10 calls", claimedCount: 10, evidenceRefs: [], claimedAt: "2026-12-26T18:00:00Z" }] });
    expect(P.verifyReport(noEv, ev)[0].status).toBe("Unverified");
  });
  it("duplicate and inflated claims flagged for review, no auto punish", () => {
    const dup = P.verifyClaim({ id: "c9", title: "2 tasks complete", claimedCount: 2, evidenceRefs: ["r1"], claimedAt: "2026-12-26T19:00:00Z" }, "Ahmed", ev, report().claims);
    expect(dup.flags.join(" ")).toContain("Duplicate");
    expect(dup.status).not.toBe("Rejected Claim");
  });
  it("3 employee dashboard score strengths weaknesses coach", () => {
    expect(P.scoreReports([report()], ev).total).toBeGreaterThan(50);
    expect(P.strengthsWeaknesses([report()], ev).strengths.length).toBeGreaterThan(0);
    expect(P.coachAnswer("Where am I weak?", [report()], ev)).toContain("kamzoriyan");
  });
  it("4 manager dashboard own department only", () => {
    expect(P.canViewPerformance({ role: "Manager", department: "Sales" }, { employee: "Ahmed", department: "Sales" })).toBe(true);
    expect(P.canViewPerformance({ role: "Manager", department: "HR" }, { employee: "Ahmed", department: "Sales" })).toBe(false);
  });
  it("5 monthly awards department and company, no fake winner empty", () => {
    const sara = report({ id: "cr2", employee: "Sara", department: "Marketing", claims: [{ id: "c3", title: "sale", claimedCount: 1, evidenceRefs: ["r3"], claimedAt: "2026-12-26T18:00:00Z" }] });
    const anchor = new Date("2026-12-26T00:00:00Z");
    expect(P.rankings([report(), sara], ev, "month", anchor)).toHaveLength(2);
    expect(P.departmentWinners([report(), sara], ev, "month", anchor)).toHaveLength(2);
    expect(P.rankings([], ev, "month", anchor)).toHaveLength(0);
  });
  it("6 three-month evaluates full quarter", () => {
    const range = P.periodRange("3months", new Date("2026-12-26T00:00:00Z"));
    expect(range.start).toBe("2026-10-01"); expect(range.end).toBe("2026-12-31");
  });
  it("7 six-month and 8 annual ranges", () => {
    expect(P.periodRange("6months", new Date("2026-12-26T00:00:00Z")).start).toBe("2026-07-01");
    expect(P.periodRange("year", new Date("2026-12-26T00:00:00Z")).end).toBe("2026-12-31");
  });
  it("9 permissions employee own only", () => {
    expect(P.canViewPerformance({ role: "Employee", employee: "Ahmed" }, { employee: "Ahmed", department: "Sales" })).toBe(true);
    expect(P.canViewPerformance({ role: "Employee", employee: "Ahmed" }, { employee: "Sara", department: "Sales" })).toBe(false);
    expect(P.canViewPerformance({ role: "CEO" }, { employee: "Sara", department: "HR" })).toBe(true);
  });
  it("10 historical reports and schedule idempotent", () => {
    const once = P.runSchedule(P.emptyPerf(), "monthly", "2026-12-26");
    expect(once.ran).toBe(true); expect(P.runSchedule(once.state, "monthly", "2026-12-26").ran).toBe(false);
  });
  it("11 missing data honest, score zero", () => {
    expect(P.scoreReports([], ev).total).toBe(0);
    expect(P.assistantPerformanceAnswer("best employee", [], ev)).toContain("invent nahi");
  });
  it("12 CEO assistant queries", () => {
    expect(P.assistantPerformanceAnswer("Aaj ki closing reports dikhao", [report()], ev, ["Ahmed", "Sara"], "2026-12-26")).toContain("1 report");
    expect(P.assistantPerformanceAnswer("Who has not submitted today's report?", [report()], ev, ["Ahmed", "Sara"], "2026-12-26")).toContain("Sara");
    expect(P.assistantPerformanceAnswer("claimed work without evidence", [report({ claims: [{ id: "cx", title: "fake claim", claimedCount: 5, evidenceRefs: [], claimedAt: "2026-12-26T18:00:00Z" }] })], ev)).toContain("fake claim");
  });
  it("dept KPIs configurable weights sum 100", () => {
    for (const dept of Object.keys(P.DEPT_KPIS)) expect(P.kpisFor(dept).reduce((s, k) => s + k.weight, 0)).toBe(100);
  });
});
