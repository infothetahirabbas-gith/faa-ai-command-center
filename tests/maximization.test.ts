
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { CREDENTIAL_SLOTS, HONEST_SCORE, credentialCatalog, slotStatus } from "@/lib/credential-center";
import { buildVerifiedBackup, stripSecrets, validateRestore } from "@/lib/backup-integrity";
import { RateLimiter } from "@/lib/ultimate-audit";

describe("100/100 maximization, honest blockers", () => {
  it("credential catalog has exact unique env names and honest status", () => {
    expect(CREDENTIAL_SLOTS.length).toBeGreaterThanOrEqual(14);
    const ids = CREDENTIAL_SLOTS.map(s=>s.id); expect(new Set(ids).size).toBe(ids.length);
    for (const s of CREDENTIAL_SLOTS) {
      expect([...s.envVars, ...(s.anyOf||[])].length).toBeGreaterThan(0);
      expect(slotStatus({}, s).status).toBe("not_connected");
      expect(slotStatus({}, s).missing.length).toBeGreaterThan(0);
    }
    const full: Record<string,string> = {};
    for (const s of CREDENTIAL_SLOTS) for (const v of [...s.envVars, ...(s.anyOf||[])]) full[v]="present-for-test";
    for (const s of credentialCatalog(full)) { expect(s.status).toBe("configured_not_verified"); expect(s.secretValuesExposed).toBe(false); }
  });
  it("score blockers sum to remaining points, 100 not faked", () => {
    expect(HONEST_SCORE.current).toBe(82);
    expect(HONEST_SCORE.remaining).toBe(18);
    expect(HONEST_SCORE.current + HONEST_SCORE.remaining).toBe(100);
    expect(HONEST_SCORE.blockers.every(b=>b.points>0 && b.needs.length>10)).toBe(true);
  });
  it("backup export/import restore roundtrip, secrets stripped, tamper refused", () => {
    const data = { records:[{id:"1",name:"Lead"}], whatsappConnection:{accessToken:"never-export"}, nested:{apiKey:"never",ok:1} };
    const file = buildVerifiedBackup(data, "2026-12-26T00:00:00.000Z");
    expect(JSON.stringify(file)).not.toContain("never-export");
    expect(JSON.stringify(file)).not.toContain("apiKey");
    const restored = validateRestore(JSON.parse(JSON.stringify(file)));
    expect(restored.ok).toBe(true);
    const tampered = JSON.parse(JSON.stringify(file)); tampered.data.records[0].name = "Changed";
    expect(validateRestore(tampered).ok).toBe(false);
    expect(stripSecrets({password:"x",keep:2})).toEqual({keep:2});
  });
  it("rate limiter blocks after limit and resets by window", () => {
    const r = new RateLimiter(2, 1000);
    expect(r.allow("a",0)).toBe(true); expect(r.allow("a",1)).toBe(true);
    expect(r.allow("a",2)).toBe(false); expect(r.allow("a",1001)).toBe(true);
  });
  it("login stays only, no red, no module banner, credential center in Settings", () => {
    const login = readFileSync("components/AuthPanel.tsx","utf8");
    expect(login).not.toContain("Create Super Admin");
    const home = readFileSync("app/page.tsx","utf8");
    expect(home).not.toContain("Modules 26"); expect(home).not.toContain("NEW v");
    const workspace = readFileSync("components/ModuleWorkspace.tsx","utf8");
    expect(workspace).toContain("CredentialCenter");
    const shell = readFileSync("components/Shell.tsx","utf8");
    expect(shell).toContain("Skip to main content"); expect(shell).toContain('id="main-content"');
    for (const f of ["app/page.tsx","app/globals.css","components/Shell.tsx","components/DashboardCharts.tsx"]) {
      expect(readFileSync(f,"utf8").toLowerCase()).not.toContain("981b2b");
    }
  });
});
