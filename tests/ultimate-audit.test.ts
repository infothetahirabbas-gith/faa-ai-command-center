import { describe, expect, it } from "vitest";
import { AGENTS, EventEngine, RateLimiter, inventory, safeRetry, verifiedCompletion } from "@/lib/ultimate-audit";

describe("ultimate master audit", () => {
  it("inventories all 120 modules with honest statuses", () => {
    const items = inventory();
    expect(items).toHaveLength(120);
    expect(new Set(items.map((i) => i.module)).size).toBe(120);
    const c = verifiedCompletion();
    expect(c.fully).toBe(88);
    expect(c.counts["PARTIALLY WORKING"]).toBe(26);
    expect(c.counts["BLOCKED"]).toBe(6);
    expect(c.verifiedPercent).toBe(73.3);
  });
  it("event engine dedupes, orders and dead-letters failures", async () => {
    const engine = new EventEngine();
    const e = { id: "1", type: "report.submitted", at: "2026-12-26T10:00:00Z", actor: "a", department: "Sales", payload: {} };
    expect(engine.publish(e)).toBe("accepted");
    expect(engine.publish(e)).toBe("duplicate");
    engine.publish({ ...e, id: "2", at: "2026-12-26T09:00:00Z" });
    const order: string[] = [];
    const result = await engine.drain(async (ev) => { order.push(ev.id); if (ev.id === "1") throw new Error("fail"); });
    expect(order[0]).toBe("2");
    expect(result).toEqual({ delivered: 1, deadLetter: 1 });
  });
  it("safe retry only retries idempotent operations", async () => {
    let calls = 0;
    await expect(safeRetry(async () => { calls++; throw new Error("x"); }, { idempotent: false, baseMs: 1 })).rejects.toThrow();
    expect(calls).toBe(1);
    calls = 0;
    const ok = await safeRetry(async () => { calls++; if (calls < 3) throw new Error("x"); return "done"; }, { idempotent: true, baseMs: 1 });
    expect(ok).toBe("done"); expect(calls).toBe(3);
  });
  it("rate limiter blocks beyond the window limit", () => {
    const limiter = new RateLimiter(2, 1000);
    expect(limiter.allow("ip", 0)).toBe(true);
    expect(limiter.allow("ip", 1)).toBe(true);
    expect(limiter.allow("ip", 2)).toBe(false);
    expect(limiter.allow("ip", 1001)).toBe(true);
  });
  it("every governed agent has schemas, permissions, limits and approval", () => {
    expect(AGENTS).toHaveLength(15);
    for (const a of AGENTS) {
      expect(a.inputSchema).toContain("question");
      expect(a.outputSchema).toContain("limitations");
      expect(a.toolPermissions.length).toBeGreaterThan(0);
      expect(a.approval).toContain("confirmation");
    }
  });
});
