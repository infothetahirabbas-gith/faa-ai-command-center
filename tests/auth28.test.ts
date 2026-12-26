import { describe, expect, it } from "vitest";
import {
  authStats, faceEnrollmentAllowed, generateBackupCodes, generateTotpSecret,
  hashPassword, isLocked, makeExpiringToken, passwordStrength, registerFailure,
  roleCanAccess, suspiciousSignals, throttleDelayMs, tokenExpired, tokenMatches,
  totpCode, validateAccountInput, verifyPassword, verifyTotp, zeroTrustCheck,
  type Account, type Session,
} from "@/lib/auth28";

const baseAccount = (over: Partial<Account> = {}): Account => ({
  id: "a1", fullName: "Test CEO", employeeId: "E1", email: "ceo@example.com",
  username: "ceo", department: "Management", designation: "CEO", role: "CEO",
  manager: "", status: "active", requireMfa: true, requireFace: false,
  forcePasswordChange: false, passwordHash: "x", passwordSalt: "y", passwordHistory: [],
  failedAttempts: 0, lockedUntil: null, totpSecret: null, backupCodeHashes: [],
  faceEnrolled: false, faceTemplateHash: null, faceConsentAt: null,
  inviteTokenHash: null, inviteExpiresAt: null, resetTokenHash: null, resetExpiresAt: null,
  createdAt: new Date().toISOString(), lastLoginAt: null, ...over,
});
const baseSession = (over: Partial<Session> = {}): Session => ({
  id: "s1", accountId: "a1", device: "Desktop", browser: "test",
  createdAt: new Date().toISOString(), lastActivityAt: new Date().toISOString(),
  expiresAt: new Date(Date.now() + 86400000).toISOString(),
  rememberDevice: false, revoked: false, suspicious: false, ...over,
});

describe("Module 28 password security", () => {
  it("hashes salted, never plaintext, verifies correctly", async () => {
    const { hash, salt } = await hashPassword("StrongPass1!xyz");
    expect(hash).not.toContain("StrongPass1");
    expect(await verifyPassword("StrongPass1!xyz", salt, hash)).toBe(true);
    expect(await verifyPassword("WrongPass1!xyz", salt, hash)).toBe(false);
    const again = await hashPassword("StrongPass1!xyz");
    expect(again.hash).not.toBe(hash); // different salt
  });
  it("strength rejects weak and guessable passwords", () => {
    expect(passwordStrength("abc").label).toBe("Weak");
    expect(passwordStrength("password123").label).toBe("Weak");
    expect(passwordStrength("Tr7!mango-Kite-92").label).toBe("Strong");
  });
  it("locks after repeated failures, throttle grows", () => {
    let a = baseAccount();
    for (let i = 0; i < 5; i++) a = registerFailure(a);
    expect(isLocked(a)).toBe(true);
    expect(throttleDelayMs(3)).toBeGreaterThan(throttleDelayMs(1));
  });
});

describe("Module 28 tokens, MFA, face consent", () => {
  it("expiring tokens match by hash and expire", async () => {
    const { token, tokenHash, expiresAt } = await makeExpiringToken(1);
    expect(await tokenMatches(token, tokenHash)).toBe(true);
    expect(await tokenMatches("wrong", tokenHash)).toBe(false);
    expect(tokenExpired(expiresAt)).toBe(false);
    expect(tokenExpired(new Date(Date.now() - 1000).toISOString())).toBe(true);
    expect(tokenExpired(null)).toBe(true);
  });
  it("TOTP generates and verifies authenticator codes", async () => {
    const secret = generateTotpSecret();
    const code = await totpCode(secret);
    expect(code).toMatch(/^\d{6}$/);
    expect(await verifyTotp(secret, code)).toBe(true);
    expect(await verifyTotp(secret, "000000")).toBe(code === "000000");
  });
  it("backup codes are hashed, not stored plain", async () => {
    const { codes, hashes } = await generateBackupCodes(4);
    expect(codes).toHaveLength(4);
    expect(hashes[0]).not.toContain(codes[0]);
  });
  it("face enrollment requires explicit consent", () => {
    expect(faceEnrollmentAllowed(false).allowed).toBe(false);
    expect(faceEnrollmentAllowed(true).allowed).toBe(true);
  });
});

describe("Module 28 zero-trust roles and sessions", () => {
  it("role areas enforced", () => {
    expect(roleCanAccess("CEO", "finance")).toBe(true);
    expect(roleCanAccess("Employee", "finance")).toBe(false);
    expect(roleCanAccess("Finance Officer", "finance")).toBe(true);
    expect(roleCanAccess("Security Administrator", "login-security")).toBe(true);
    expect(roleCanAccess("Read-only Viewer", "security")).toBe(false);
  });
  it("zero-trust denies suspended, revoked, expired, wrong role", () => {
    expect(zeroTrustCheck({ account: baseAccount(), session: baseSession(), area: "dashboard" }).allowed).toBe(true);
    expect(zeroTrustCheck({ account: baseAccount({ status: "suspended" }), session: baseSession(), area: "dashboard" }).allowed).toBe(false);
    expect(zeroTrustCheck({ account: baseAccount(), session: baseSession({ revoked: true }), area: "dashboard" }).allowed).toBe(false);
    expect(zeroTrustCheck({ account: baseAccount(), session: baseSession({ expiresAt: new Date(Date.now() - 1).toISOString() }), area: "dashboard" }).allowed).toBe(false);
    expect(zeroTrustCheck({ account: baseAccount({ role: "Employee" }), session: baseSession(), area: "finance" }).allowed).toBe(false);
    expect(zeroTrustCheck({ account: null, session: null, area: "dashboard" }).allowed).toBe(false);
  });
  it("account validation catches duplicates and bad input", () => {
    const existing = [baseAccount()];
    expect(validateAccountInput({ fullName: "X Y", email: "ceo@example.com", username: "new", role: "Employee" }, existing).email).toBeTruthy();
    expect(validateAccountInput({ fullName: "X Y", email: "bad", username: "ok_name", role: "Employee" }, []).email).toBeTruthy();
    expect(Object.keys(validateAccountInput({ fullName: "X Y", email: "a@b.com", username: "ok_name", role: "Employee" }, []))).toHaveLength(0);
  });
  it("stats and suspicious signals from real records only", () => {
    const events = Array.from({ length: 5 }, (_, i) => ({
      id: `e${i}`, at: new Date().toISOString(), type: "login_failed",
      accountId: "a1", detail: "fail", severity: "warning" as const }));
    const stats = authStats([baseAccount()], [baseSession()], events);
    expect(stats.failedLogins).toBe(5);
    expect(stats.activeSessions).toBe(1);
    expect(suspiciousSignals(events, "a1")).toContain("Repeated failed passwords");
  });
});

describe("E2E journey: account to login to revoke (local model)", () => {
  it("create, hash, login verify, session, revoke, denied", async () => {
    const { hash, salt } = await hashPassword("Tr7!mango-Kite-92");
    const account = baseAccount({ passwordHash: hash, passwordSalt: salt });
    expect(await verifyPassword("Tr7!mango-Kite-92", account.passwordSalt, account.passwordHash)).toBe(true);
    const session = baseSession();
    expect(zeroTrustCheck({ account, session, area: "dashboard" }).allowed).toBe(true);
    const revoked = { ...session, revoked: true };
    expect(zeroTrustCheck({ account, session: revoked, area: "dashboard" }).allowed).toBe(false);
  });
});
