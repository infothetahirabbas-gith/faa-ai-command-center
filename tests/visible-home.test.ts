import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
describe("visible executive homepage", () => {
  it("homepage shows premium professional wording, no version or module numbers", () => {
    const page = readFileSync("app/page.tsx", "utf8");
    for (const marker of ["AVADA", "Fly Aviation Travel", "One Platform. Total Business Intelligence.",
      "One Platform. Total Business Intelligence", "Password Protection OFF", "Employee Accounts", "Login Security",
      "Voice Assistant", "WhatsApp Command", "Email Intelligence", "People and Leadership",
      "Access Management", "Expand the System", "Company Memory", "AI Analysis",
      "Performance Command", "Daily Closing Reports", "Awards Center", "My Performance", "Enterprise Intelligence", "Settings"]) {
      expect(page).toContain(marker);
    }
    expect(page).not.toContain("NEW v");
    expect(page).not.toContain("Modules 26");
    expect(page).not.toContain("—");
  });
  it("first screen panels exist outside Tools tab", () => {
    const ws = readFileSync("components/ModuleWorkspace.tsx", "utf8");
    for (const marker of ["Inbox Agent: WhatsApp Unread + Email Unread", "Reply approval", "Company Memory, dono sites se trained", "Assigned Employee: GM (General Manager)"]) {
      expect(ws).toContain(marker);
    }
  });
});
