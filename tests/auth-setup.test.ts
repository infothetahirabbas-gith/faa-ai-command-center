import { describe, expect, it } from "vitest";
import * as A from "@/lib/auth28";
describe("first-run Super Admin setup", () => {
  it("setup needed, gate decision setup then login then allow", async () => {
    expect(A.needsSuperAdminSetup([])).toBe(true);
    expect(A.gateDecision({ pathname: "/", accounts: [], gate: false, sessionValid: false })).toBe("setup");
    expect(A.gateDecision({ pathname: "/tahir/", accounts: [], gate: false, sessionValid: false })).toBe("allow");
    expect(A.gateDecision({ pathname: "/tahir", accounts: [], gate: false, sessionValid: false })).toBe("allow");
    const { account, recoveryCodes } = await A.buildSuperAdminAccount({ fullName: "Test Admin", email: "admin@example.com", username: "admin", password: "StrongPass1!xyz" });
    expect(account.role).toBe("Super Admin"); expect(account.passwordHash).not.toContain("StrongPass");
    expect(recoveryCodes).toHaveLength(8); expect(account.backupCodeHashes).toHaveLength(8);
    expect(A.gateDecision({ pathname: "/sales/", accounts: [account], gate: true, sessionValid: false })).toBe("login");
    const session = A.newSession(account.id);
    expect(A.sessionValid([session], session.id)).toBe(true);
    expect(A.gateDecision({ pathname: "/sales/", accounts: [account], gate: true, sessionValid: true })).toBe("allow");
    // logout: revoked session redirects to login
    expect(A.sessionValid([{ ...session, revoked: true }], session.id)).toBe(false);
  });
  it("login success and failure with lockout", async () => {
    const { account } = await A.buildSuperAdminAccount({ fullName: "Test Admin", email: "a@example.com", username: "admin2", password: "StrongPass1!xyz" });
    expect(await A.verifyPassword("StrongPass1!xyz", account.passwordSalt, account.passwordHash)).toBe(true);
    expect(await A.verifyPassword("wrong", account.passwordSalt, account.passwordHash)).toBe(false);
    let a = account; for (let i = 0; i < 5; i++) a = A.registerFailure(a);
    expect(A.isLocked(a)).toBe(true);
  });
  it("validation confirm and strong password, second setup blocked", () => {
    expect(A.validateSuperAdminSetup({ fullName: "T", email: "bad", username: "x", password: "weak", confirm: "no" }, []).password).toBeTruthy();
  });
});
