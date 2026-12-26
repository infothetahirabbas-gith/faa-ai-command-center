import { describe, expect, it } from "vitest";
import {
  EMPLOYEE_ASSIGN_MODULES, EMPLOYEE_ROLES, OPTION_SETS, addCustomOption, buildAnalysisSummary,
  computeSalesTotals, createEmployeeRecord, employeesFromRecords, exportableWhatsAppConnection,
  filterRecords, findDuplicate, mergeOptions, moduleTotals, permanentDelete, recordsToCsv,
  importRecords, removeRecords, restoreRecords, validateWhatsAppConnection, whatsappStatus,
  type LocalRecord,
} from "@/lib/local";
import { ROLE_PERMISSIONS, branchScoped, can } from "@/lib/auth";
import {
  ACCESS_MODULES, changeGrantStatus, createGrant, mailtoInvite, presetMatrix, removeGrant,
  validateGrant, whatsappInvite, whoHasAccess,
} from "@/lib/access";
import { analyzeWithGemini, geminiStatus, safeModel } from "@/lib/server/gemini";
import { parseVoiceCommand } from "@/lib/voice";

const rec = (id: string, module: string, extra: Partial<LocalRecord> = {}): LocalRecord => ({
  id, module, title: `Record ${id}`, detail: "Entered detail", status: "New", owner: "", branch: "",
  value: null, createdAt: "2026-12-26T10:00:00Z", updatedAt: "2026-12-26T10:00:00Z", ...extra,
});

describe("employee, GM and Super Admin options", () => {
  it("roles include Super Admin first and GM, assign modules cover people modules", () => {
    expect(EMPLOYEE_ROLES[0]).toBe("Super Admin");
    expect(EMPLOYEE_ROLES).toContain("GM (General Manager)");
    for (const m of ["calling", "leads", "whatsapp", "sales", "bookings", "customers", "hr"]) expect(EMPLOYEE_ASSIGN_MODULES).toContain(m);
  });
  it("inline add employee saves into Employees and is selectable, no fake seed", () => {
    expect(employeesFromRecords([])).toEqual([]);
    const gm = createEmployeeRecord({ name: "Ahmed Raza", role: "GM (General Manager)", branch: "Lahore", department: "Sales" }, "e1", "2026-12-26T10:00:00Z");
    const list = employeesFromRecords([gm]);
    expect(list[0]).toMatchObject({ name: "Ahmed Raza", role: "GM (General Manager)", branch: "Lahore" });
  });
  it("call record stores employee, search and employee filter and export include it", () => {
    const call = rec("c1", "calling", { employee: "Ahmed Raza", employeeRole: "GM (General Manager)", outcome: "Connected" });
    expect(filterRecords([call], "ahmed", "All statuses", "newest")).toHaveLength(1);
    expect(filterRecords([call], "", "All statuses", "newest", "Ahmed Raza")).toHaveLength(1);
    expect(filterRecords([call], "", "All statuses", "newest", "Someone Else")).toHaveLength(0);
    const csv = recordsToCsv([call]);
    expect(csv).toContain("Ahmed Raza"); expect(csv).toContain("GM (General Manager)");
    expect(importRecords(csv, "csv", "calling", "2026-12-26T12:00:00Z").records[0].employee).toBe("Ahmed Raza");
  });
  it("super admin RBAC has full permissions and no branch scope", () => {
    expect(can("super_admin", "security.manage")).toBe(true);
    expect(ROLE_PERMISSIONS.super_admin.length).toBe(ROLE_PERMISSIONS.ceo.length);
    expect(branchScoped("super_admin")).toBe(false);
  });
});

describe("rich dropdown options with custom add and reuse", () => {
  it("presets cover service, source, payment, booking, attendance, leave", () => {
    expect(OPTION_SETS.service).toEqual(expect.arrayContaining(["Flight", "Visa", "Umrah", "Tour", "Hotel", "Insurance"]));
    expect(OPTION_SETS.leadSource).toContain("Meta Ads");
    expect(OPTION_SETS.paymentMethod).toContain("Easypaisa");
    expect(OPTION_SETS.bookingStatus).toContain("Confirmed");
    expect(OPTION_SETS.attendance).toContain("Present");
    expect(OPTION_SETS.leaveType).toContain("Sick Leave");
    expect(OPTION_SETS.outcome).toContain("Unanswered");
  });
  it("custom option adds once, dedupes case-insensitively and merges for reuse", () => {
    const first = addCustomOption({}, "branch", "Multan");
    expect(first.added).toBe(true);
    const second = addCustomOption(first.custom, "branch", "multan");
    expect(second.added).toBe(false); expect(second.value).toBe("Multan");
    expect(mergeOptions(OPTION_SETS.branch, first.custom.branch)).toContain("Multan");
  });
});

describe("sales and all-module data totals", () => {
  const sales = [
    rec("s1", "sales", { value: 1000, paymentStatus: "Paid", currency: "PKR", employee: "Ahmed" }),
    rec("s2", "sales", { value: 500, paymentStatus: "Unpaid" }),
    rec("s3", "sales", { value: 200, paymentStatus: "Refunded" }),
    rec("s4", "sales", { value: 9999, paymentStatus: "Paid", deletedAt: "2026-12-26T11:00:00Z" }),
  ];
  it("sales totals only from entered active records", () => {
    const t = computeSalesTotals(sales);
    expect(t).toMatchObject({ count: 3, totalSales: 1700, received: 1000, pending: 500, refunded: 200 });
    expect(Math.round(t.average ?? 0)).toBe(567);
  });
  it("module totals and analysis summary exclude removed, no secrets", () => {
    expect(moduleTotals(sales, "sales").total).toBe(3);
    const summary = buildAnalysisSummary([...sales, rec("x", "leads", { phone: "+923001234567", email: "a@b.com" })]);
    expect(summary.recordsAnalyzed).toBe(4);
    expect(JSON.stringify(summary)).not.toContain("923001234567");
    expect(JSON.stringify(summary)).not.toContain("a@b.com");
  });
});

describe("remove, restore, bulk, trash, last Super Admin", () => {
  const admin = createEmployeeRecord({ name: "Boss", role: "Super Admin" }, "a1", "2026-12-26T10:00:00Z");
  const staff = createEmployeeRecord({ name: "Staff One", role: "Sales Executive" }, "a2", "2026-12-26T10:00:00Z");
  it("soft remove hides from employees, restore brings back, permanent delete only from trash", () => {
    const out = removeRecords([admin, staff], ["a2"], "2026-12-26T11:00:00Z");
    expect(out.removed).toEqual(["a2"]);
    expect(employeesFromRecords(out.records)).toHaveLength(1);
    const restored = restoreRecords(out.records, ["a2"], "2026-12-26T12:00:00Z");
    expect(employeesFromRecords(restored)).toHaveLength(2);
    expect(permanentDelete(out.records, ["a2"])).toHaveLength(1);
    expect(permanentDelete(restored, ["a2"])).toHaveLength(2);
  });
  it("bulk remove protects last Super Admin", () => {
    const out = removeRecords([admin, staff], ["a1", "a2"], "2026-12-26T11:00:00Z");
    expect(out.blocked).toEqual(["Boss"]);
    expect(out.removed).toEqual(["a2"]);
  });
  it("duplicate warning by phone or email", () => {
    const existing = rec("d1", "customers", { phone: "+92 300 1234567", email: "a@b.com" });
    expect(findDuplicate([existing], "customers", "+923001234567", "")?.id).toBe("d1");
    expect(findDuplicate([existing], "customers", "", "A@B.com")?.id).toBe("d1");
    expect(findDuplicate([existing], "leads", "+923001234567", "")).toBeNull();
  });
});

describe("WhatsApp connect honesty and token safety", () => {
  const conn = { number: "+923001234567", displayName: "Fly Aviation", branch: "", employee: "Ahmed", employeeRole: "GM (General Manager)",
    method: "Official WhatsApp Business Platform API", phoneNumberId: "123", wabaId: "456", accessToken: "secret-token", verifyToken: "verify-secret", savedAt: "2026-12-26T10:00:00Z" };
  it("status is Setup saved, never Connected without Meta validation", () => {
    expect(whatsappStatus(null)).toBe("Not connected");
    expect(whatsappStatus(conn)).toBe("Setup saved");
    expect(whatsappStatus(conn, true)).toBe("Connected");
  });
  it("token never in exportable connection, validation needs country code", () => {
    expect(JSON.stringify(exportableWhatsAppConnection(conn))).not.toContain("secret-token");
    expect(validateWhatsAppConnection({ number: "03001234567", displayName: "Fly", method: "API" }).number).toBeTruthy();
    expect(validateWhatsAppConnection({ number: "+923001234567", displayName: "Fly", method: "API" })).toEqual({});
  });
});

describe("access management, single thing, email and WhatsApp invite", () => {
  it("presets build 23-module matrix, Full edits all, View only edits none", () => {
    expect(ACCESS_MODULES).toHaveLength(23);
    const full = presetMatrix("Full"); const view = presetMatrix("View only");
    expect(Object.values(full).every((p) => p.view && p.edit && p.export && p.comment)).toBe(true);
    expect(Object.values(view).every((p) => p.view && !p.edit && !p.export)).toBe(true);
    expect(presetMatrix("Staff").finance.view).toBe(false);
  });
  it("single record grant, mailto and wa.me links, revoke and last super admin guard", () => {
    const grant = createGrant({ name: "Sara", email: "sara@example.com", phone: "+923001234567", role: "Manager",
      branch: "All Branches", preset: "Manager", expiry: "2027-01-31", status: "Active",
      scope: "record", scopeId: "r1", scopeTitle: "Umrah booking Ahmed" }, "g1", "2026-12-26T10:00:00Z");
    expect(grant.inviteCode).toMatch(/^FAA-/);
    expect(mailtoInvite(grant, "https://faa-ai-command-center.vercel.app")).toContain("mailto:sara%40example.com");
    expect(whatsappInvite(grant, "https://faa-ai-command-center.vercel.app")).toContain("https://wa.me/923001234567?text=");
    expect(decodeURIComponent(whatsappInvite(grant, "https://x.app"))).toContain("Umrah booking Ahmed");
    expect(changeGrantStatus([grant], "g1", "Revoked", "2026-12-26T11:00:00Z").grants[0].status).toBe("Revoked");
    const boss = createGrant({ name: "Boss", email: "boss@example.com", phone: "", role: "Super Admin", branch: "All Branches",
      preset: "Full", expiry: "", status: "Active", scope: "dashboard", scopeTitle: "Dashboard" }, "g2", "2026-12-26T10:00:00Z");
    expect(changeGrantStatus([boss], "g2", "Revoked", "2026-12-26T11:00:00Z").blocked).toBe(true);
    expect(removeGrant([boss], "g2").blocked).toBe(true);
    expect(whoHasAccess([grant])).toContain("Sara");
    expect(validateGrant({ name: "Sara", email: "", phone: "", role: "Manager" }).contact).toBeTruthy();
  });
});

describe("Gemini server integration, mocked", () => {
  it("status boolean only, safe model default, no key honest fallback", async () => {
    expect(geminiStatus({}).connected).toBe(false);
    expect(geminiStatus({ GEMINI_API_KEY: "test" }).connected).toBe(true);
    expect(JSON.stringify(geminiStatus({ GEMINI_API_KEY: "test-secret" }))).not.toContain("test-secret");
    expect(safeModel("evil-model")).toBe("gemini-2.5-flash");
    const out = await analyzeWithGemini({ question: "Sales report do", summary: { recordsAnalyzed: 0 } }, { env: {} });
    expect(out.connected).toBe(false); expect(out.answer).toContain("Not connected");
  });
  it("mocked Gemini answer parses, key only in header", async () => {
    let seenHeader = "";
    const fetchImpl = (async (_url: string, init: { headers: Record<string, string> }) => {
      seenHeader = init.headers["x-goog-api-key"];
      return { ok: true, json: async () => ({ candidates: [{ content: { parts: [{ text: "Verified data: 3 records." }] } }] }) };
    }) as unknown as typeof fetch;
    const out = await analyzeWithGemini({ question: "Analysis do", summary: { recordsAnalyzed: 3 } },
      { env: { GOOGLE_AI_STUDIO_API_KEY: "mock-key" }, fetchImpl });
    expect(out.ok).toBe(true); expect(out.answer).toContain("Verified data");
    expect(seenHeader).toBe("mock-key");
  });
});

describe("voice command parser English and Roman Urdu", () => {
  it("open, sales today, whatsapp unanswered, employee report", () => {
    expect(parseVoiceCommand("Calling kholo")).toMatchObject({ kind: "open", href: "/calling/" });
    expect(parseVoiceCommand("Open sales")).toMatchObject({ kind: "open", href: "/sales/" });
    expect(parseVoiceCommand("Aaj ki sales do")).toMatchObject({ kind: "sales_today" });
    expect(parseVoiceCommand("WhatsApp unanswered dikhao")).toMatchObject({ kind: "whatsapp_unanswered" });
    expect(parseVoiceCommand("Ahmed ki report do")).toMatchObject({ kind: "employee_report", name: "Ahmed" });
  });
  it("add person with role, search, remove", () => {
    expect(parseVoiceCommand("Add employee Ahmed GM")).toMatchObject({ kind: "add", module: "employees", name: "Ahmed", role: "GM (General Manager)" });
    expect(parseVoiceCommand("Add super admin Sara")).toMatchObject({ kind: "add", role: "Super Admin" });
    expect(parseVoiceCommand("Search Ahmed")).toMatchObject({ kind: "search", query: "ahmed" });
    expect(parseVoiceCommand("Remove Ahmed")).toMatchObject({ kind: "remove", name: "Ahmed" });
    expect(parseVoiceCommand("Ahmed ko remove karo")).toMatchObject({ kind: "remove", name: "Ahmed" });
  });
});

import { addCustomField, buildBackup, createCustomModule, INTEGRATION_SLOTS } from "@/lib/expand";
describe("expandable system", () => {
  it("custom module and field creation with duplicate guards", () => {
    const out = createCustomModule({ name: "Visa Files", icon: "Briefcase" }, [], "2026-12-26T10:00:00Z");
    expect(out.module?.slug).toBe("custom-visa-files");
    expect(createCustomModule({ name: "Visa Files", icon: "Grid" }, [out.module!], "2026-12-26T10:00:00Z").error).toContain("pehle se");
    const field = addCustomField([], { module: "bookings", label: "Passport Number", type: "text" }, "f1");
    expect(field.fields).toHaveLength(1);
    expect(addCustomField(field.fields, { module: "bookings", label: "passport number", type: "text" }, "f2").error).toContain("pehle se");
    const select = addCustomField([], { module: "leads", label: "Visa Type", type: "select", options: "Visit, Work" }, "f3");
    expect(select.fields[0].options).toEqual(["Visit", "Work"]);
  });
  it("integration slots and backup never include secrets", () => {
    expect(INTEGRATION_SLOTS.map((s) => s.id)).toEqual(expect.arrayContaining(["meta-ads", "google-ads", "whatsapp", "telephony", "crm", "website-forms", "email", "payment", "llm"]));
    const backup = buildBackup({ records: [], accessToken: "secret", whatsappConnection: { accessToken: "x" } });
    expect(JSON.stringify(backup)).not.toContain("secret");
  });
});

import { DEFAULT_ASSISTANT_LANGUAGE, accuracySections, detectAssistantLanguage, missingDataAnswerRomanUrdu } from "@/lib/voice";
describe("assistant Roman Urdu default and accuracy", () => {
  it("defaults Roman Urdu, English only on English writing or selection, Urdu script detected", () => {
    expect(DEFAULT_ASSISTANT_LANGUAGE).toBe("roman-urdu");
    expect(detectAssistantLanguage("Aaj ki sales do")).toBe("roman-urdu");
    expect(detectAssistantLanguage("Show sales today please")).toBe("english");
    expect(detectAssistantLanguage("Aaj ki sales do", "english")).toBe("english");
    expect(detectAssistantLanguage("آج کی سیلز بتاؤ")).toBe("urdu");
  });
  it("missing data answer is Roman Urdu, names missing source, invents nothing", () => {
    const answer = missingDataAnswerRomanUrdu("Sales", "CRM database");
    expect(answer).toContain("invent nahi karunga");
    expect(answer).toContain("CRM database");
    expect(answer).toContain("records analyzed 0");
    expect(answer).not.toMatch(/\b\d{4,}\b/);
    const sections = accuracySections({ verified: "3 entered records", calculated: "total 1700", recordsAnalyzed: 3, missingSources: ["Meta Ads"] });
    expect(sections).toContain("Verified fact");
    expect(sections).toContain("Missing sources: Meta Ads");
  });
});

import { SEED_FACTS, findConflicts, knowledgeAnswer, memoryStats, mergeFacts } from "@/lib/knowledge";
describe("company knowledge memory from both sites", () => {
  it("seed facts carry source URL and fetched date from both domains", () => {
    expect(SEED_FACTS.length).toBeGreaterThanOrEqual(15);
    expect(SEED_FACTS.every((f) => f.sourceUrl.startsWith("https://") && f.fetchedAt === "2026-12-26")).toBe(true);
    const stats = memoryStats(SEED_FACTS);
    expect(stats.bySource["flyaviationtravel.com"]).toBeGreaterThan(0);
    expect(stats.bySource["faatravel.vercel.app"]).toBeGreaterThan(0);
  });
  it("merge deduplicates and conflicts stay side by side", () => {
    expect(mergeFacts(SEED_FACTS, SEED_FACTS)).toHaveLength(SEED_FACTS.length);
    const conflicts = findConflicts(SEED_FACTS);
    expect(conflicts.some((c) => c.topic.includes("branch"))).toBe(true);
  });
  it("assistant company answer Roman Urdu citing source site", () => {
    const answer = knowledgeAnswer("Company ki branches aur contact number batao");
    expect(answer).toContain("03111-248-111");
    expect(answer).toContain("flyaviationtravel.com");
    expect(answer).toContain("invent kuch nahi");
    expect(knowledgeAnswer("random unrelated xyz")).toBeNull();
  });
});

import { canSendReply, inboxItems, replyLink, unreadSummary } from "@/lib/inbox";
describe("inbox agent approval gate", () => {
  const rec = (id: string, module: string, status: string, extra: object = {}) => ({
    id, module, title: "Customer A", detail: "Visa price?", service: module === "communication" ? "Email" : "Visa", owner: "", value: null,
    status, currency: "PKR", employee: "", employeeRole: "", branch: "", phone: "+923001234567",
    email: "a@example.com", createdAt: "2026-12-26T00:00:00Z", updatedAt: "2026-12-26T01:00:00Z", ...extra,
  }) as never;
  it("unread count and Roman Urdu summary", () => {
    const items = inboxItems([rec("1", "whatsapp", "Unanswered"), rec("2", "communication", "New"), rec("3", "whatsapp", "Answered")]);
    expect(items.filter((i) => i.unread)).toHaveLength(2);
    expect(unreadSummary(items)).toContain("Unread kul 2");
    expect(unreadSummary([])).toContain("invent nahi karunga");
  });
  it("no send without approval, links correct after approval", () => {
    const draft = { itemId: "1", channel: "WhatsApp" as const, recipient: "Customer A", contact: "+92 300 1234567", message: "Assalam o alaikum", approved: false };
    expect(canSendReply(draft).ok).toBe(false);
    expect(canSendReply({ ...draft, approved: true }).ok).toBe(true);
    expect(replyLink(draft)).toContain("wa.me/923001234567");
    expect(replyLink({ ...draft, channel: "Email", contact: "a@example.com" })).toContain("mailto:a@example.com");
  });
});
