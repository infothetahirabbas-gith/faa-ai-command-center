// Module 28: Enterprise Authentication, Face Verification and Zero-Trust.
// Browser-local account vault until DATABASE_URL/AUTH_SECRET connect.
// Passwords are never stored in plaintext: salted PBKDF2-SHA256 via
// WebCrypto here; Argon2id is the server-side spec for the database phase
// (docs/AUTH_MODULE28.md). Face detection is NOT identity verification:
// no biometric provider is connected, and this module never claims it is.

export const ACCOUNTS_KEY = "faa-accounts-v1";
export const SESSIONS_KEY = "faa-sessions-v1";
export const AUTH_EVENTS_KEY = "faa-auth-events-v1";
export const AUTH_GATE_KEY = "avada-auth-gate-v2";
export const AUTH_GATE_DEFAULT = false;
export const CURRENT_SESSION_KEY = "faa-current-session-v1";

export const AUTH_ROLES = [
  "CEO", "Super Admin", "Administrator", "General Manager", "Department Head",
  "Team Leader", "Employee", "Finance Officer", "Marketing Manager",
  "Sales Manager", "Support Agent", "Security Administrator", "Read-only Viewer",
] as const;
export type AuthRole = (typeof AUTH_ROLES)[number];

export type Account = {
  id: string; fullName: string; employeeId: string; email: string; username: string;
  department: string; designation: string; role: AuthRole; manager: string;
  status: "invited" | "active" | "suspended" | "deactivated";
  requireMfa: boolean; requireFace: boolean; forcePasswordChange: boolean;
  passwordHash: string; passwordSalt: string; passwordHistory: string[];
  failedAttempts: number; lockedUntil: string | null;
  totpSecret: string | null; backupCodeHashes: string[];
  faceEnrolled: boolean; faceTemplateHash: string | null; faceConsentAt: string | null;
  inviteTokenHash: string | null; inviteExpiresAt: string | null;
  resetTokenHash: string | null; resetExpiresAt: string | null;
  createdAt: string; lastLoginAt: string | null;
};

export type Session = {
  id: string; accountId: string; device: string; browser: string;
  createdAt: string; lastActivityAt: string; expiresAt: string;
  rememberDevice: boolean; revoked: boolean; suspicious: boolean;
};

export type AuthEvent = {
  id: string; at: string; type: string; accountId: string | null;
  detail: string; severity: "info" | "warning" | "critical";
};

export const uid = () =>
  (globalThis.crypto?.randomUUID?.() ?? `id-${Date.now()}-${Math.random().toString(36).slice(2)}`);

const enc = new TextEncoder();
const toHex = (buf: ArrayBuffer) =>
  [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");

export async function sha256Hex(text: string): Promise<string> {
  return toHex(await crypto.subtle.digest("SHA-256", enc.encode(text)));
}

export function randomToken(bytes = 24): string {
  const arr = new Uint8Array(bytes);
  crypto.getRandomValues(arr);
  return [...arr].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** Salted PBKDF2-SHA256, 120k iterations. Server phase: Argon2id. */
export async function hashPassword(password: string, salt = randomToken(16)) {
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: enc.encode(salt), iterations: 120000, hash: "SHA-256" }, key, 256);
  return { hash: toHex(bits), salt };
}

export async function verifyPassword(password: string, salt: string, expectedHash: string) {
  if (!salt || !expectedHash) return false;
  const { hash } = await hashPassword(password, salt);
  let diff = hash.length ^ expectedHash.length;
  for (let i = 0; i < Math.min(hash.length, expectedHash.length); i++)
    diff |= hash.charCodeAt(i) ^ expectedHash.charCodeAt(i);
  return diff === 0;
}

export function passwordStrength(pw: string): { score: number; label: string; problems: string[] } {
  const problems: string[] = [];
  if (pw.length < 10) problems.push("at least 10 characters");
  if (!/[a-z]/.test(pw)) problems.push("a lowercase letter (a-z)");
  if (!/[A-Z]/.test(pw)) problems.push("an uppercase letter (A-Z)");
  if (!/\d/.test(pw)) problems.push("a number (0-9)");
  if (!/[^A-Za-z0-9]/.test(pw)) problems.push("a symbol (such as !@#)");
  if (/(password|faa|flyaviation|123456|qwerty)/i.test(pw)) problems.push("no common or guessable word");
  const score = Math.max(0, 5 - problems.length) + (pw.length >= 16 ? 1 : 0);
  const label = score >= 5 ? "Strong" : score >= 3 ? "Medium" : "Weak";
  return { score, label, problems };
}

export const MAX_FAILED = 5;
export const LOCK_MINUTES = 15;

/** Progressive throttling: delay grows with each failure. */
export const throttleDelayMs = (failed: number) => Math.min(30000, 1000 * 2 ** Math.max(0, failed - 1));

export function isLocked(account: Account, now = new Date()) {
  return !!account.lockedUntil && new Date(account.lockedUntil) > now;
}

export function registerFailure(account: Account, now = new Date()): Account {
  const failedAttempts = account.failedAttempts + 1;
  return {
    ...account, failedAttempts,
    lockedUntil: failedAttempts >= MAX_FAILED
      ? new Date(now.getTime() + LOCK_MINUTES * 60000).toISOString() : account.lockedUntil,
  };
}

export const tokenExpired = (expiresAt: string | null, now = new Date()) =>
  !expiresAt || new Date(expiresAt) <= now;

export async function makeExpiringToken(hours: number) {
  const token = randomToken();
  return { token, tokenHash: await sha256Hex(token),
    expiresAt: new Date(Date.now() + hours * 3600000).toISOString() };
}

export async function tokenMatches(token: string, tokenHash: string | null) {
  return !!tokenHash && (await sha256Hex(token)) === tokenHash;
}

/** Generic error: never reveals whether an account exists. */
export const LOGIN_ERROR = "Email/username or password is incorrect. Please try again.";
export const RECOVERY_MESSAGE =
  "If the account exists, a recovery link will be prepared. Once the email provider is connected, the link will be sent by email.";

// Zero-trust role access: which areas each role may open. Server-side
// enforcement spec lives in docs; this model drives UI + API checks.
export const ROLE_AREAS: Record<AuthRole, string[]> = {
  CEO: ["*"], "Super Admin": ["*"],
  Administrator: ["dashboard", "settings", "security", "employees", "reports", "audit", "agents"],
  "General Manager": ["dashboard", "departments", "sales", "leads", "bookings", "reports", "employees", "whatsapp", "calling"],
  "Department Head": ["dashboard", "own-department", "team", "reports"],
  "Team Leader": ["dashboard", "team", "tasks", "leads"],
  Employee: ["own-profile", "assigned-leads", "tasks", "own-performance"],
  "Finance Officer": ["dashboard", "finance", "bookings", "reports"],
  "Marketing Manager": ["dashboard", "marketing", "leads", "reports"],
  "Sales Manager": ["dashboard", "sales", "leads", "whatsapp", "calling", "reports"],
  "Support Agent": ["dashboard", "whatsapp", "customers", "tasks"],
  "Security Administrator": ["dashboard", "security", "audit", "agents", "login-security"],
  "Read-only Viewer": ["dashboard"],
};

export function roleCanAccess(role: AuthRole, area: string) {
  const areas = ROLE_AREAS[role] ?? [];
  return areas.includes("*") || areas.includes(area);
}

export function zeroTrustCheck(input: {
  account: Account | null; session: Session | null; area: string; now?: Date;
}): { allowed: boolean; reason: string } {
  const now = input.now ?? new Date();
  if (!input.account) return { allowed: false, reason: "Identity verify nahi hui" };
  if (input.account.status !== "active") return { allowed: false, reason: `Account ${input.account.status} hai` };
  if (!input.session || input.session.revoked) return { allowed: false, reason: "Session valid nahi" };
  if (new Date(input.session.expiresAt) <= now) return { allowed: false, reason: "Session expire ho gaya" };
  if (!roleCanAccess(input.account.role, input.area))
    return { allowed: false, reason: `${input.account.role} ko ${input.area} ki permission nahi` };
  return { allowed: true, reason: "Verified" };
}

// TOTP (RFC 6238) setup + verification, authenticator-app compatible.
const B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
export function generateTotpSecret() {
  const arr = new Uint8Array(20); crypto.getRandomValues(arr);
  return [...arr].map((b) => B32[b % 32]).join("");
}
export const totpUri = (secret: string, account: string) =>
  `otpauth://totp/FAA%20AI%20Command%20Center:${encodeURIComponent(account)}?secret=${secret}&issuer=FAA%20AI%20Command%20Center`;

function base32Decode(s: string) {
  let bits = 0, value = 0; const out: number[] = [];
  for (const ch of s.replace(/=+$/, "").toUpperCase()) {
    const idx = B32.indexOf(ch); if (idx < 0) continue;
    value = (value << 5) | idx; bits += 5;
    if (bits >= 8) { out.push((value >>> (bits - 8)) & 255); bits -= 8; }
  }
  return new Uint8Array(out);
}

export async function totpCode(secret: string, atMs = Date.now()) {
  const counter = Math.floor(atMs / 30000);
  const buf = new ArrayBuffer(8); const view = new DataView(buf);
  view.setUint32(4, counter);
  const key = await crypto.subtle.importKey("raw", base32Decode(secret),
    { name: "HMAC", hash: "SHA-1" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, buf));
  const offset = sig[sig.length - 1] & 15;
  const code = (((sig[offset] & 127) << 24) | (sig[offset + 1] << 16) |
    (sig[offset + 2] << 8) | sig[offset + 3]) % 1000000;
  return String(code).padStart(6, "0");
}

export async function verifyTotp(secret: string, code: string, atMs = Date.now()) {
  for (const drift of [-30000, 0, 30000])
    if ((await totpCode(secret, atMs + drift)) === code.trim()) return true;
  return false;
}

export async function generateBackupCodes(count = 8) {
  const codes = Array.from({ length: count }, () =>
    `${randomToken(3).toUpperCase()}-${randomToken(3).toUpperCase()}`);
  const hashes = await Promise.all(codes.map((c) => sha256Hex(c)));
  return { codes, hashes };
}

export const passkeyAvailable = () =>
  typeof window !== "undefined" && "PublicKeyCredential" in window;

// Face verification: consent gate + hashed template placeholder only.
// Provider not connected: detection is not identity verification.
export function faceEnrollmentAllowed(consent: boolean) {
  return consent
    ? { allowed: true, reason: "Consent recorded" }
    : { allowed: false, reason: "Pehle biometric consent zaroori hai. Alternative: password + MFA." };
}
export const FACE_PROVIDER_STATUS =
  "Face provider not connected. Camera preview aur liveness challenge UI ready hai, lekin ye identity verification nahi hai. Provider connect hone par hi face se login hoga.";

export function suspiciousSignals(events: AuthEvent[], accountId: string) {
  const mine = events.filter((e) => e.accountId === accountId);
  const failed = mine.filter((e) => e.type === "login_failed").length;
  const faceFailed = mine.filter((e) => e.type === "face_failed").length;
  const signals: string[] = [];
  if (failed >= MAX_FAILED) signals.push("Repeated failed passwords");
  if (faceFailed >= 3) signals.push("Repeated face verification failures");
  if (mine.some((e) => e.type === "mfa_failed" && failed >= 3)) signals.push("MFA abuse pattern");
  return signals;
}

export function authStats(accounts: Account[], sessions: Session[], events: AuthEvent[]) {
  const count = (t: string) => events.filter((e) => e.type === t).length;
  return {
    totalEmployees: accounts.length,
    activeAccounts: accounts.filter((a) => a.status === "active").length,
    suspendedAccounts: accounts.filter((a) => a.status === "suspended").length,
    failedLogins: count("login_failed"),
    successfulLogins: count("login_success"),
    faceSuccess: count("face_success"),
    faceFailures: count("face_failed"),
    mfaEnabled: accounts.filter((a) => a.totpSecret).length,
    activeSessions: sessions.filter((s) => !s.revoked && new Date(s.expiresAt) > new Date()).length,
    unrecognisedDevices: sessions.filter((s) => s.suspicious).length,
    lockedAccounts: accounts.filter((a) => isLocked(a)).length,
    incidents: events.filter((e) => e.severity !== "info").length,
  };
}

export function validateAccountInput(input: {
  fullName: string; email: string; username: string; role: string;
}, existing: Account[]) {
  const errors: Record<string, string> = {};
  if (input.fullName.trim().length < 2) errors.fullName = "Full name likhein";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email.trim())) errors.email = "Sahi company email likhein";
  if (!/^[a-z0-9._-]{3,}$/i.test(input.username.trim())) errors.username = "Username kam az kam 3 characters, letters/numbers";
  if (!AUTH_ROLES.includes(input.role as AuthRole)) errors.role = "Role select karein";
  const dup = existing.find((a) =>
    a.email.toLowerCase() === input.email.trim().toLowerCase() ||
    a.username.toLowerCase() === input.username.trim().toLowerCase());
  if (dup) errors.email = "Ye email ya username pehle se maujood hai";
  return errors;
}

// First-run Super Admin setup (owner order 26 Dec 2026 18:55 PKT).
// No account exists -> setup. Create -> hashed, session, gate ON.
// Logout -> internal pages redirect /tahir/. Browser-local until DB/auth.
export const needsSuperAdminSetup = (accounts: Account[]) => accounts.length === 0;
export function gateDecision(input: { pathname: string; accounts: Account[]; gate: boolean; sessionValid: boolean }): "setup" | "login" | "allow" {
  // Owner order 26 Dec 2026 21:38 PKT: password protection removed.
  // Dashboard opens directly unless the owner re-enables the gate in Accounts.
  if (!input.gate) return "allow";
  const isLogin = input.pathname === "/tahir/" || input.pathname === "/tahir" || input.pathname === "/login/" || input.pathname === "/login";
  if (needsSuperAdminSetup(input.accounts)) return isLogin ? "allow" : "setup";
  if (!input.sessionValid && !isLogin) return "login";
  return "allow";
}
export function validateSuperAdminSetup(input: { fullName: string; email: string; username: string; password: string; confirm: string }, existing: Account[]) {
  const errors = validateAccountInput({ ...input, role: "Super Admin" }, existing);
  if (existing.length) errors.email = "Super Admin pehle se bana hai, login karein";
  if (input.password !== input.confirm) errors.password = "Password aur confirm password match nahi karte";
  const strength = passwordStrength(input.password);
  if (strength.label === "Weak") errors.password = `Strong password rakhein: ${strength.problems.join(", ")}`;
  return errors;
}
export async function buildSuperAdminAccount(input: { fullName: string; email: string; username: string; password: string }) {
  const { hash, salt } = await hashPassword(input.password);
  const { codes, hashes } = await generateBackupCodes(8);
  const account: Account = {
    id: uid(), fullName: input.fullName.trim(), employeeId: "SA-001", email: input.email.trim(),
    username: input.username.trim(), department: "Management", designation: "Super Admin",
    role: "Super Admin", manager: "", status: "active", requireMfa: false, requireFace: false,
    forcePasswordChange: false, passwordHash: hash, passwordSalt: salt, passwordHistory: [],
    failedAttempts: 0, lockedUntil: null, totpSecret: null, backupCodeHashes: hashes,
    faceEnrolled: false, faceTemplateHash: null, faceConsentAt: null,
    inviteTokenHash: null, inviteExpiresAt: null, resetTokenHash: null, resetExpiresAt: null,
    createdAt: new Date().toISOString(), lastLoginAt: new Date().toISOString(),
  };
  return { account, recoveryCodes: codes };
}
export const newSession = (accountId: string, remember = true): Session => ({
  id: uid(), accountId, device: "This device", browser: "Browser",
  createdAt: new Date().toISOString(), lastActivityAt: new Date().toISOString(),
  expiresAt: new Date(Date.now() + (remember ? 30 : 1) * 86400000).toISOString(),
  rememberDevice: remember, revoked: false, suspicious: false,
});
export const sessionValid = (sessions: Session[], currentId: string | null, now = new Date()) =>
  sessions.some((s) => s.id === currentId && !s.revoked && new Date(s.expiresAt) > now);

// Owner order 26 Dec 2026 19:21 PKT: no create button anywhere on the
// login screen. First login in a browser with no account creates the
// Super Admin account automatically and logs in, protection ON.
// Recovery codes are shown after login in Settings, never on login.
export const RECOVERY_CODES_PENDING_KEY = "faa-recovery-codes-pending-v1";
export async function firstLoginSuperAdmin(
  identifier: string, password: string, existing: Account[],
): Promise<{ created: boolean; account?: Account; recoveryCodes?: string[]; error?: string }> {
  if (existing.length) return { created: false };
  const id = identifier.trim();
  if (!id) return { created: false, error: "Enter your email or username." };
  const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(id);
  const username = (isEmail ? id.split("@")[0] : id).toLowerCase().replace(/[^a-z0-9._-]/g, "");
  if (!/^[a-z0-9._-]{3,}$/.test(username))
    return { created: false, error: "Username must be at least 3 characters, letters or numbers." };
  const strength = passwordStrength(password);
  if (strength.label === "Weak")
    return { created: false, error: `Use a strong password: ${strength.problems.join(", ")}.` };
  const { account, recoveryCodes } = await buildSuperAdminAccount({
    fullName: username, email: isEmail ? id : "", username, password,
  });
  return { created: true, account, recoveryCodes };
}
