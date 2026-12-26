import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
describe("visible new system", () => {
  it("homepage shows v1.0 quick actions in HTML source", () => {
    const page = readFileSync("app/page.tsx", "utf8");
    for (const marker of ["NEW v1.0 Module 28 Secure Login", "Secure Login", "Employee Accounts", "Login Security", "Voice Agent (Urdu)", "Connect WhatsApp + Unread", "Email Unread", "Add Employee / GM / Super Admin", "Give Access by Email / WhatsApp", "Expand System", "Company Memory, dono sites", "AI Analysis (Google AI Studio)"]) {
      expect(page).toContain(marker);
    }
    expect(page).not.toContain("—");
  });
  it("first screen panels exist outside Tools tab", () => {
    const ws = readFileSync("components/ModuleWorkspace.tsx", "utf8");
    for (const marker of ["Inbox Agent: WhatsApp Unread + Email Unread", "Reply approval", "Company Memory, dono sites se trained", "Assigned Employee: GM (General Manager)"]) {
      expect(ws).toContain(marker);
    }
  });
});
