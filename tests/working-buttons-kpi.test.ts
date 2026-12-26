import { describe, expect, it } from "vitest";
import { readFileSync } from "fs";
import { computeKpiValue } from "@/lib/kpi-cards";
import { validateWhatsAppConnection, whatsappStatus, type LocalRecord } from "@/lib/local";

const rec = (over: Partial<LocalRecord>): LocalRecord => ({
  id: "1", module: "whatsapp", title: "Customer", detail: "", status: "New", owner: "",
  branch: "", value: null, createdAt: "2026-12-26T00:00:00Z", updatedAt: "2026-12-26T00:00:00Z", ...over,
});
const wa = [
  rec({ id: "1", status: "Unanswered", employee: "Ali (GM (General Manager))", value: 5 }),
  rec({ id: "2", status: "Open", employee: "Sara", value: 15 }),
  rec({ id: "3", status: "Resolved", value: 25 }),
  rec({ id: "4", status: "Follow-up due" }),
];

describe("WhatsApp KPI cards compute from entered records", () => {
  it("exact seven cards, real counts, never Data unavailable", () => {
    expect(computeKpiValue("Open conversations", wa, "whatsapp")).toBe("3");
    expect(computeKpiValue("Unanswered", wa, "whatsapp")).toBe("1");
    expect(computeKpiValue("Median first response", wa, "whatsapp")).toContain("15");
    expect(computeKpiValue("Assigned", wa, "whatsapp")).toBe("2");
    expect(computeKpiValue("Resolved", wa, "whatsapp")).toBe("1");
    expect(computeKpiValue("Missed opportunities", wa, "whatsapp")).toBe("1");
    expect(computeKpiValue("Follow-ups due", wa, "whatsapp")).toBe("1");
  });
  it("zero when none, every module", () => {
    for (const slug of ["whatsapp", "sales", "leads", "calling", "finance", "hr"])
      expect(computeKpiValue("Open conversations", [], slug)).toBe("0");
    expect(computeKpiValue("Revenue", [], "sales")).toBe("PKR 0");
  });
});

describe("WhatsApp connect validation and status", () => {
  it("clear Roman Urdu validation, saved status persists shape", () => {
    expect(validateWhatsAppConnection({ number: "0300", displayName: "", method: "" }).number).toContain("country code");
    expect(validateWhatsAppConnection({ number: "+923001234567", displayName: "Fly Aviation Travel", method: "Official WhatsApp Business Platform API" })).toEqual({});
    expect(whatsappStatus(null)).toBe("Not connected");
    expect(whatsappStatus({ number: "+923001234567", displayName: "FAA", branch: "", employee: "", employeeRole: "", method: "Official WhatsApp Business Platform API", phoneNumberId: "1", wabaId: "2", accessToken: "x", verifyToken: "y", savedAt: "2026-12-26" })).toBe("Setup saved");
  });
});

describe("No dead clicks: homepage cards and module panels deep-link open", () => {
  const home = readFileSync("app/page.tsx", "utf8");
  const workspace = readFileSync("components/ModuleWorkspace.tsx", "utf8");
  const modulePage = readFileSync("app/[module]/page.tsx", "utf8");
  it("12 homepage cards open working panels", () => {
    for (const href of ["/assistant/#voice-agent", "/whatsapp/?open=connect#connect-whatsapp", "/communication/?open=email#inbox-agent",
      "/employees/?open=create#workspace", "/settings/?open=access#workspace", "/settings/?open=expand#workspace",
      "/knowledge/?open=memory#company-memory", "/intelligence/?open=ai#workspace", "/calling/?open=create#workspace",
      "/sales/?open=records#workspace", "/reports/?open=records#workspace", "/security/?open=access#workspace"])
      expect(home).toContain(href);
  });
  it("workspace auto-opens connect/create/access/expand/ai and workspace is first", () => {
    for (const open of ["connect", "email", "create", "access", "expand", "memory", "ai", "records"])
      expect(workspace).toContain(`open === "${open}"`);
    expect(modulePage.indexOf("<ModuleWorkspace")).toBeLessThan(modulePage.indexOf("Module KPIs"));
    expect(readFileSync("components/ui.tsx", "utf8")).not.toContain(">Data unavailable<");
  });
});

describe("Sales KPI cards, zero tolerance Data unavailable", () => {
  it("sales exact eight cards compute, PKR and percent formats", () => {
    const sales = [rec({ module: "sales", status: "Quotation sent", value: 100000 }),
      rec({ id: "2", module: "sales", status: "Won", value: 50000 }),
      rec({ id: "3", module: "sales", status: "Lost", value: 0 })];
    expect(computeKpiValue("Open opportunities", sales, "sales")).toBe("1");
    expect(computeKpiValue("Quotations sent", sales, "sales")).toBe("1");
    expect(computeKpiValue("Conversion rate", sales, "sales")).toContain("%");
    expect(computeKpiValue("Won", sales, "sales")).toBe("1");
    expect(computeKpiValue("Lost", sales, "sales")).toBe("1");
    expect(computeKpiValue("Pipeline value", sales, "sales")).toBe("PKR 150000");
    expect(computeKpiValue("Pipeline value", [], "sales")).toBe("PKR 0");
    expect(computeKpiValue("Conversion rate", [], "sales")).toContain("0%");
  });
});
