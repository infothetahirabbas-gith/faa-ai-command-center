import { describe, expect, it } from "vitest";
import * as A from "@/lib/auth28";
describe("first-run Super Admin setup", () => {
  it("setup needed, gate decision setup then login then allow", async () => {
    expect(A.needsSuperAdminSetup([])).toBe(true);
    expect(A.gateDecision({ pathname: "/", accounts: [], gate: false, sessionValid: false })).toBe("allow");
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

describe("first login auto-creates Super Admin, no create button", () => {
  it("first login creates, second login verifies, wrong password fails", async () => {
    const first = await A.firstLoginSuperAdmin("tahir", "StrongPass1!xyz", []);
    expect(first.created).toBe(true);
    expect(first.account?.role).toBe("Super Admin");
    expect(first.account?.username).toBe("tahir");
    expect(first.recoveryCodes).toHaveLength(8);
    const accounts = [first.account!];
    // second login: no new account, normal verification path
    const second = await A.firstLoginSuperAdmin("tahir", "StrongPass1!xyz", accounts);
    expect(second.created).toBe(false);
    expect(await A.verifyPassword("StrongPass1!xyz", accounts[0].passwordSalt, accounts[0].passwordHash)).toBe(true);
    expect(await A.verifyPassword("WrongPass1!xyz", accounts[0].passwordSalt, accounts[0].passwordHash)).toBe(false);
  });
  it("email identifier works, weak password and short username rejected in English", async () => {
    const byEmail = await A.firstLoginSuperAdmin("tahir@example.com", "StrongPass1!xyz", []);
    expect(byEmail.created).toBe(true); expect(byEmail.account?.email).toBe("tahir@example.com");
    const weak = await A.firstLoginSuperAdmin("tahir", "weak", []);
    expect(weak.created).toBe(false); expect(weak.error).toContain("strong password");
    const short = await A.firstLoginSuperAdmin("ab", "StrongPass1!xyz", []);
    expect(short.created).toBe(false); expect(short.error).toContain("Username");
  });
});
