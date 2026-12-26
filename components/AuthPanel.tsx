"use client";
import { useEffect, useRef, useState } from "react";
import {
  ACCOUNTS_KEY, SESSIONS_KEY, AUTH_EVENTS_KEY, AUTH_GATE_KEY, CURRENT_SESSION_KEY,
  AUTH_ROLES, FACE_PROVIDER_STATUS, LOGIN_ERROR, RECOVERY_MESSAGE, ROLE_AREAS,
  authStats, faceEnrollmentAllowed, generateBackupCodes, generateTotpSecret,
  hashPassword, isLocked, makeExpiringToken, passkeyAvailable, passwordStrength,
  registerFailure, sha256Hex, suspiciousSignals, throttleDelayMs, tokenExpired,
  totpUri, uid, validateAccountInput, verifyPassword, verifyTotp,
  firstLoginSuperAdmin, newSession, RECOVERY_CODES_PENDING_KEY,
  type Account, type AuthEvent, type AuthRole, type Session,
} from "@/lib/auth28";
import { loadJson, saveJson } from "@/lib/local";

const inputCls = "surface mt-1 w-full rounded-xl px-3 py-2.5";
const btnCls = "rounded-full bg-[#0e7490] px-5 py-2.5 text-sm font-extrabold text-white disabled:opacity-50";
const ghostCls = "surface rounded-full px-4 py-2 text-sm font-bold";

function useAuthStore() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [events, setEvents] = useState<AuthEvent[]>([]);
  const [gate, setGate] = useState(false);
  useEffect(() => {
    setAccounts(loadJson<Account[]>(ACCOUNTS_KEY, []));
    setSessions(loadJson<Session[]>(SESSIONS_KEY, []));
    setEvents(loadJson<AuthEvent[]>(AUTH_EVENTS_KEY, []));
    setGate(loadJson<boolean>(AUTH_GATE_KEY, false));
  }, []);
  const saveAccounts = (v: Account[]) => { setAccounts(v); saveJson(ACCOUNTS_KEY, v); };
  const saveSessions = (v: Session[]) => { setSessions(v); saveJson(SESSIONS_KEY, v); };
  const log = (type: string, accountId: string | null, detail: string,
    severity: AuthEvent["severity"] = "info") => {
    setEvents((prev) => {
      const next = [{ id: uid(), at: new Date().toISOString(), type, accountId, detail, severity }, ...prev].slice(0, 500);
      saveJson(AUTH_EVENTS_KEY, next); return next;
    });
  };
  const saveGate = (v: boolean) => { setGate(v); saveJson(AUTH_GATE_KEY, v); };
  return { accounts, sessions, events, gate, saveAccounts, saveSessions, log, saveGate };
}

const deviceInfo = () => ({
  device: /Mobile|Android|iPhone/i.test(navigator.userAgent) ? "Mobile" : "Desktop/Laptop",
  browser: navigator.userAgent.slice(0, 80),
});

export function LoginPanel() {
  const store = useAuthStore();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [totp, setTotp] = useState("");
  const [needTotp, setNeedTotp] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function login() {
    setBusy(true); setMessage("");
    // Central server auth first when Neon + AUTH_SECRET are configured.
    // First server login creates the Super Admin in PostgreSQL. If server
    // auth is not configured yet, the existing browser-local vault is used.
    try {
      const res = await fetch("/api/auth", { method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ identifier, password }) });
      const body = await res.json().catch(() => null) as
        { ok?: boolean; configured?: boolean; created?: boolean; error?: string;
          user?: { fullName?: string } } | null;
      if (body?.configured) {
        if (!res.ok || !body.ok) {
          setMessage(body.error ?? LOGIN_ERROR); setBusy(false); return;
        }
        store.saveGate(true);
        setMessage(body.created
          ? "Welcome. Your central Super Admin account is ready. Opening your dashboard."
          : `Welcome ${body.user?.fullName ?? ""}, login successful. Opening your dashboard.`);
        setBusy(false);
        setTimeout(() => { window.location.href = "/"; }, 900);
        return;
      }
    } catch { /* fall through to local vault */ }
    // Fresh read at click time so first-login detection is never stale.
    const accounts = loadJson<Account[]>(ACCOUNTS_KEY, []);
    if (accounts.length === 0) {
      // No account in this browser yet: this first login creates the
      // Super Admin account automatically. No create button anywhere.
      const result = await firstLoginSuperAdmin(identifier, password, accounts);
      if (!result.created || !result.account) {
        setMessage(result.error ?? LOGIN_ERROR); setBusy(false); return;
      }
      const session = newSession(result.account.id, true);
      store.saveAccounts([result.account]); store.saveSessions([session]);
      saveJson(CURRENT_SESSION_KEY, session.id); store.saveGate(true);
      saveJson(RECOVERY_CODES_PENDING_KEY, result.recoveryCodes ?? []);
      store.log("super_admin_created", result.account.id,
        "First login created the Super Admin account, password protection ON", "critical");
      setMessage("Welcome. Your account is ready and password protection is ON. Recovery codes are waiting in Settings. Opening your dashboard.");
      setBusy(false);
      setTimeout(() => { window.location.href = "/"; }, 1200);
      return;
    }
    const account = accounts.find((a) =>
      (a.email && a.email.toLowerCase() === identifier.trim().toLowerCase()) ||
      a.username.toLowerCase() === identifier.trim().toLowerCase());
    await new Promise((r) => setTimeout(r, account ? throttleDelayMs(account.failedAttempts) : 800));
    if (!account || account.status !== "active" || isLocked(account) ||
        !(await verifyPassword(password, account.passwordSalt, account.passwordHash))) {
      if (account) {
        const updated = registerFailure(account);
        store.saveAccounts(accounts.map((a) => a.id === account.id ? updated : a));
        store.log("login_failed", account.id,
          isLocked(updated) ? "Account temporarily locked after repeated failures" : "Failed login attempt",
          isLocked(updated) ? "critical" : "warning");
      } else store.log("login_failed", null, "Failed login, unknown identifier", "warning");
      setMessage(account && isLocked(account)
        ? "Account temporarily locked. Try again later or contact the administrator."
        : LOGIN_ERROR);
      setBusy(false); return;
    }
    if (account.totpSecret && !needTotp) { setNeedTotp(true); setMessage("Enter the 6-digit code from your authenticator app."); setBusy(false); return; }
    if (account.totpSecret && !(await verifyTotp(account.totpSecret, totp))) {
      store.log("mfa_failed", account.id, "MFA code incorrect", "warning");
      setMessage("MFA code is incorrect."); setBusy(false); return;
    }
    const session: Session = {
      id: uid(), accountId: account.id, ...deviceInfo(),
      createdAt: new Date().toISOString(), lastActivityAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 30 * 86400000).toISOString(),
      rememberDevice: true, revoked: false, suspicious: false,
    };
    store.saveSessions([session, ...loadJson<Session[]>(SESSIONS_KEY, [])]);
    saveJson(CURRENT_SESSION_KEY, session.id);
    store.saveAccounts(accounts.map((a) => a.id === account.id
      ? { ...a, failedAttempts: 0, lockedUntil: null, lastLoginAt: new Date().toISOString() } : a));
    store.log("login_success", account.id, `${account.fullName} (${account.role}) login`);
    setMessage(account.forcePasswordChange
      ? "Login successful. A password change is required, set a new password from the Accounts page."
      : `Welcome ${account.fullName}, login successful. Opening your dashboard.`);
    setBusy(false);
    setTimeout(() => { window.location.href = "/"; }, 900);
  }

  return (
    <section className="mx-auto w-full max-w-md" aria-label="Secure login">
      <div className="surface rounded-[2rem] border border-white/10 p-8 shadow-2xl">
        <div className="text-center">
          <img src="/logo.svg" alt="Fly Aviation Travel logo" width={110} height={110} className="mx-auto" />
        </div>
        <form className="mt-7 space-y-4" onSubmit={(e) => { e.preventDefault(); if (!busy) login(); }}>
          <label className="block text-sm font-bold">Email or Username
            <input className={inputCls} value={identifier} onChange={(e)=>setIdentifier(e.target.value)} autoComplete="username" /></label>
          <label className="block text-sm font-bold">Password
            <span className="flex gap-2"><input className={inputCls} type={showPw?"text":"password"} value={password} onChange={(e)=>setPassword(e.target.value)} autoComplete="current-password" />
            <button type="button" className={`${ghostCls} mt-1 shrink-0`} onClick={()=>setShowPw(!showPw)}>{showPw?"Hide":"Show"}</button></span></label>
          {needTotp ? <label className="block text-sm font-bold">Two-factor code<input className={inputCls} inputMode="numeric" value={totp} onChange={(e)=>setTotp(e.target.value)} /></label> : null}
          <button type="submit" className={`${btnCls} w-full`} disabled={busy}>{busy?"Verifying...":"Secure Login"}</button>
        </form>
        {message ? <p role="status" className="mt-5 rounded-2xl bg-[#171a21] p-4 text-sm font-bold text-white">{message}</p> : null}
      </div>
    </section>
  );
}

export function RecoveryCodesSettings() {
  const [codes, setCodes] = useState<string[]>([]);
  useEffect(() => { setCodes(loadJson<string[]>(RECOVERY_CODES_PENDING_KEY, [])); }, []);
  if (!codes.length) return null;
  const download = () => {
    const blob = new Blob([`AVADA recovery codes\n${codes.join("\n")}\nKeep them safe, do not share.`], { type: "text/plain" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "faa-recovery-codes.txt"; a.click();
  };
  return (
    <div className="mt-5 rounded-2xl border-2 border-[#0e7490] p-5" aria-label="Recovery codes">
      <h3 className="text-lg font-extrabold">Recovery codes</h3>
      <p className="muted mt-1 text-sm">Copy or download these codes and keep them in a safe place. They help you recover your account. Dismiss this panel only after saving them.</p>
      <p className="mt-3 break-all font-mono text-sm font-bold">{codes.join("  ")}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className={ghostCls} onClick={() => navigator.clipboard?.writeText(codes.join("\n"))}>Copy codes</button>
        <button type="button" className={ghostCls} onClick={download}>Download codes</button>
        <button type="button" className={btnCls} onClick={() => { saveJson(RECOVERY_CODES_PENDING_KEY, []); setCodes([]); }}>I have saved them</button>
      </div>
    </div>
  );
}

export function AccountsPanel() {
  const store = useAuthStore();
  const [form, setForm] = useState({ fullName: "", employeeId: "", email: "", username: "",
    department: "Management", designation: "", role: "CEO" as AuthRole, manager: "",
    password: "", requireMfa: true, requireFace: false });
  const [message, setMessage] = useState("");
  const [inviteLink, setInviteLink] = useState("");
  const [backupCodes, setBackupCodes] = useState<string[]>([]);
  const [consent, setConsent] = useState(false);
  const [selected, setSelected] = useState("");
  const videoRef = useRef<HTMLVideoElement>(null);
  const [liveness, setLiveness] = useState("");
  const set = (k: string, v: string | boolean) => setForm((f) => ({ ...f, [k]: v }));

  async function create(inviteOnly: boolean) {
    const errors = validateAccountInput(form, store.accounts);
    if (Object.keys(errors).length) { setMessage(Object.values(errors).join(". ")); return; }
    const strength = passwordStrength(form.password);
    if (!inviteOnly && strength.label === "Weak") {
      setMessage(`Password is weak: ${strength.problems.join(", ")}`); return;
    }
    const { hash, salt } = inviteOnly ? { hash: "", salt: "" } : await hashPassword(form.password);
    const invite = inviteOnly ? await makeExpiringToken(72) : null;
    const account: Account = {
      id: uid(), fullName: form.fullName.trim(), employeeId: form.employeeId.trim(),
      email: form.email.trim(), username: form.username.trim(), department: form.department,
      designation: form.designation.trim(), role: form.role, manager: form.manager.trim(),
      status: inviteOnly ? "invited" : "active", requireMfa: form.requireMfa,
      requireFace: form.requireFace, forcePasswordChange: false,
      passwordHash: hash, passwordSalt: salt, passwordHistory: [],
      failedAttempts: 0, lockedUntil: null, totpSecret: null, backupCodeHashes: [],
      faceEnrolled: false, faceTemplateHash: null, faceConsentAt: null,
      inviteTokenHash: invite?.tokenHash ?? null, inviteExpiresAt: invite?.expiresAt ?? null,
      resetTokenHash: null, resetExpiresAt: null,
      createdAt: new Date().toISOString(), lastLoginAt: null,
    };
    store.saveAccounts([account, ...store.accounts]);
    store.log(inviteOnly ? "account_invited" : "account_created", account.id,
      `${account.fullName} (${account.role}) account ${inviteOnly ? "invite" : "create"}`);
    if (invite) setInviteLink(`${window.location.origin}/tahir/?invite=${invite.token}`);
    setMessage(inviteOnly
      ? "Invite tayyar hai, 72 ghante valid. Link email/WhatsApp se bhejein, account tab active hoga jab employee identity verify karke password set kare."
      : `${account.fullName} account created. Log in from the Login page.`);
  }

  const patch = (id: string, changes: Partial<Account>, event: string, detail: string) => {
    store.saveAccounts(store.accounts.map((a) => a.id === id ? { ...a, ...changes } : a));
    store.log(event, id, detail, "warning");
  };

  async function setupMfa(account: Account) {
    const secret = generateTotpSecret();
    const { codes, hashes } = await generateBackupCodes();
    patch(account.id, { totpSecret: secret, backupCodeHashes: hashes, requireMfa: true },
      "mfa_enabled", `${account.fullName} MFA setup`);
    setBackupCodes(codes);
    setMessage(`MFA secret: ${secret}. Add this URI to your authenticator app: ${totpUri(secret, account.email)}. Backup codes are below, store them safely, they will not be shown again.`);
  }

  async function enrollFace(account: Account) {
    const gate = faceEnrollmentAllowed(consent);
    if (!gate.allowed) { setMessage(gate.reason); return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      if (videoRef.current) videoRef.current.srcObject = stream;
    } catch { setMessage("Camera permission nahi mili. Alternative authentication: password + MFA."); return; }
    const challenge = ["Sar left ghumayein", "Sar right ghumayein", "Muskurayein", "Aankhein jhapkayein"][
      Math.floor(Math.random() * 4)];
    setLiveness(`Liveness challenge: ${challenge}. Phir Enroll confirm dabayein.`);
    setSelected(account.id);
  }

  async function confirmFace() {
    const account = store.accounts.find((a) => a.id === selected);
    if (!account) return;
    const templateHash = await sha256Hex(`face-template-placeholder:${account.id}:${Date.now()}`);
    patch(account.id, { faceEnrolled: true, faceTemplateHash: templateHash,
      faceConsentAt: new Date().toISOString() }, "face_enrolled",
      `${account.fullName} face enrollment recorded, raw image save nahi hui`);
    setMessage(`Enrollment recorded. ${FACE_PROVIDER_STATUS} No raw face image was stored, only a hashed template placeholder.`);
  }

  const stats = authStats(store.accounts, store.sessions, store.events);
  return (
    <section className="space-y-6" aria-label="Account management">
      <header>
        <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#0e7490]">Module 28</p>
        <h1 className="mt-1 text-3xl font-extrabold">Employee Accounts aur Access</h1>
        <p className="muted mt-2 max-w-3xl text-sm">CEO/administrator accounts banata hai, public registration band hai. Accounts browser-local vault mein hain jab tak database/auth server connect na ho. Password salted hash mein save hota hai, plain text kabhi nahi.</p>
      </header>

      <div className="surface rounded-3xl border-2 border-[#0e7490] p-5">
        <h2 className="text-xl font-extrabold">Password protection (auth gate)</h2>
        <p className="muted mt-1 text-sm">Owner order: password protection is OFF and the dashboard opens directly with no login screen. Accounts and database stay dormant. Turn this ON later only if you want login protection back in this browser.</p>
        <p className="mt-2 font-extrabold">Status: {store.gate ? "ON, login required" : "OFF, dashboard opens directly"}</p>
        <button className={`${btnCls} mt-3`} disabled={!store.gate && !store.accounts.some((a) => a.status === "active" && (a.role === "CEO" || a.role === "Super Admin"))}
          onClick={() => { store.saveGate(!store.gate);
            store.log("auth_gate_changed", null, `Auth gate ${!store.gate ? "ON" : "OFF"}`, "critical"); }}>
          {store.gate ? "Turn password protection OFF" : "Turn password protection ON"}</button>
        {!store.accounts.some((a) => a.status === "active" && (a.role === "CEO" || a.role === "Super Admin"))
          ? <p className="muted mt-2 text-xs">ON karne ke liye pehle active CEO ya Super Admin account zaroori hai.</p> : null}
      </div>

      <form className="surface grid gap-4 rounded-3xl p-5 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); create(false); }}>
        <h2 className="text-xl font-extrabold sm:col-span-2">Naya employee account</h2>
        {([["fullName", "Full name"], ["employeeId", "Employee ID"], ["email", "Company email"],
          ["username", "Username"], ["designation", "Designation"], ["manager", "Reporting manager"]] as const).map(([k, label]) => (
          <label key={k} className="text-sm font-bold">{label}
            <input className={inputCls} value={form[k]} onChange={(e) => set(k, e.target.value)} /></label>))}
        <label className="text-sm font-bold">Department
          <select className={inputCls} value={form.department} onChange={(e) => set("department", e.target.value)}>
            {["Management", "Sales", "Calling", "Marketing", "Operations", "Finance", "HR", "Support", "Visa", "Umrah", "Flights", "Tours"].map((d) => <option key={d}>{d}</option>)}
          </select></label>
        <label className="text-sm font-bold">Role
          <select className={inputCls} value={form.role} onChange={(e) => set("role", e.target.value)}>
            {AUTH_ROLES.map((r) => <option key={r}>{r}</option>)}</select></label>
        <label className="text-sm font-bold">Password (invite par khali chhorein)
          <input className={inputCls} type="password" value={form.password} autoComplete="new-password"
            onChange={(e) => set("password", e.target.value)} />
          <span className="muted text-xs">Strength: {passwordStrength(form.password).label}</span></label>
        <div className="space-y-2 text-sm font-bold">
          <label className="flex gap-2"><input type="checkbox" checked={form.requireMfa}
            onChange={(e) => set("requireMfa", e.target.checked)} /> MFA lazmi</label>
          <label className="flex gap-2"><input type="checkbox" checked={form.requireFace}
            onChange={(e) => set("requireFace", e.target.checked)} /> Face verification lazmi (provider ke baad)</label>
        </div>
        <div className="flex flex-wrap gap-3 sm:col-span-2">
          <button type="submit" className={btnCls}>Create account</button>
          <button type="button" className={ghostCls} onClick={() => create(true)}>Create invite link (72 hours)</button>
        </div>
        {inviteLink ? <p className="break-all text-sm font-bold sm:col-span-2">Invite link: {inviteLink}</p> : null}
        {message ? <p role="status" className="rounded-2xl bg-[#171a21] p-4 text-sm font-bold text-white sm:col-span-2">{message}</p> : null}
        {backupCodes.length ? <p className="text-sm font-bold sm:col-span-2">Backup codes: {backupCodes.join("  ")}</p> : null}
      </form>

      <div className="surface rounded-3xl p-5">
        <h2 className="text-xl font-extrabold">Accounts ({stats.totalEmployees}), active {stats.activeAccounts}, suspended {stats.suspendedAccounts}</h2>
        <label className="mt-3 flex items-start gap-2 text-sm font-bold">
          <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
          Biometric consent: main apni marzi se face enrollment ki ijazat deta/deti hoon. Raw image save nahi hogi, alternative password + MFA hai, enrollment kabhi bhi revoke ho sakta hai.</label>
        {liveness ? <div className="mt-3"><p className="font-bold">{liveness}</p>
          <video ref={videoRef} autoPlay muted playsInline className="mt-2 w-full max-w-md rounded-2xl" aria-label="Face enrollment camera" />
          <button className={`${btnCls} mt-2`} onClick={confirmFace}>Enroll confirm</button></div> : null}
        <div className="mt-4 space-y-3">
          {store.accounts.length === 0 ? <p className="muted text-sm">No accounts yet. Create the first CEO account above.</p> : null}
          {store.accounts.map((a) => (
            <article key={a.id} className="rounded-2xl border p-4">
              <p className="font-extrabold">{a.fullName} <span className="muted text-sm">({a.role}, {a.department}, {a.status}{isLocked(a) ? ", LOCKED" : ""})</span></p>
              <p className="muted text-sm">{a.email} | @{a.username} | MFA {a.totpSecret ? "on" : "off"} | Face {a.faceEnrolled ? "enrolled" : "not enrolled"} | Last login {a.lastLoginAt ?? "kabhi nahi"}</p>
              <p className="muted text-xs">Areas: {(ROLE_AREAS[a.role] ?? []).join(", ")}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button className={ghostCls} onClick={() => patch(a.id, { status: "active" }, "account_activated", a.fullName)}>Activate</button>
                <button className={ghostCls} onClick={() => patch(a.id, { status: "suspended" }, "account_suspended", a.fullName)}>Suspend</button>
                <button className={ghostCls} onClick={() => patch(a.id, { status: "deactivated" }, "account_deactivated", a.fullName)}>Deactivate</button>
                <button className={ghostCls} onClick={() => patch(a.id, { forcePasswordChange: true }, "force_password_change", a.fullName)}>Force password change</button>
                <button className={ghostCls} onClick={() => patch(a.id, { failedAttempts: 0, lockedUntil: null }, "account_unlocked", a.fullName)}>Unlock</button>
                <button className={ghostCls} onClick={() => {
                  store.saveSessions(store.sessions.map((s) => s.accountId === a.id ? { ...s, revoked: true } : s));
                  store.log("sessions_revoked", a.id, a.fullName, "warning"); }}>Revoke sessions</button>
                <button className={ghostCls} onClick={async () => { const st=passwordStrength(form.password); if(st.label==="Weak"){setMessage(`New password upar Password field mein strong likhein: ${st.problems.join(", ")}`);return;} const {hash,salt}=await hashPassword(form.password); patch(a.id,{passwordHash:hash,passwordSalt:salt,passwordHistory:[a.passwordHash,...a.passwordHistory].slice(0,5),forcePasswordChange:false,failedAttempts:0,lockedUntil:null},"password_changed",a.fullName); setMessage(`${a.fullName} password changed.`); }}>Change password (from field above)</button>
                <button className={ghostCls} onClick={() => setupMfa(a)}>MFA setup</button>
                <button className={ghostCls} onClick={() => enrollFace(a)}>Face enroll</button>
                {a.faceEnrolled ? <button className={ghostCls} onClick={() =>
                  patch(a.id, { faceEnrolled: false, faceTemplateHash: null, faceConsentAt: null },
                    "face_revoked", a.fullName)}>Face revoke/delete</button> : null}
              </div>
            </article>))}
        </div>
        <p className="muted mt-3 text-xs">Passkey/WebAuthn is browser mein: {passkeyAvailable() ? "available hai, server credential ke baad register hoga" : "available nahi"}. Hardware keys aur passkeys server auth phase mein.</p>
      </div>
    </section>
  );
}

export function LoginSecurityPanel() {
  const store = useAuthStore();
  const stats = authStats(store.accounts, store.sessions, store.events);
  const cards: [string, number][] = [
    ["Total registered employees", stats.totalEmployees], ["Active accounts", stats.activeAccounts],
    ["Suspended accounts", stats.suspendedAccounts], ["Failed login attempts", stats.failedLogins],
    ["Successful logins", stats.successfulLogins], ["Face verification success", stats.faceSuccess],
    ["Face verification failures", stats.faceFailures], ["MFA enabled accounts", stats.mfaEnabled],
    ["Active sessions", stats.activeSessions], ["Unrecognised devices", stats.unrecognisedDevices],
    ["Locked accounts", stats.lockedAccounts], ["Security incidents", stats.incidents],
  ];
  return (
    <section className="space-y-6" aria-label="Login security dashboard">
      <header>
        <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#0e7490]">Module 28, Cybersecurity Guardian</p>
        <h1 className="mt-1 text-3xl font-extrabold">Login Security Dashboard</h1>
        <p className="muted mt-2 text-sm">Tamam numbers asal local auth records se hain. Server login history database/auth connect hone par yahi dashboard dikhayega.</p>
      </header>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map(([label, value]) => (
          <article key={label} className="surface rounded-2xl p-4">
            <p className="muted text-xs font-bold uppercase">{label}</p>
            <p className="mt-2 text-3xl font-extrabold">{value}</p>
          </article>))}
      </div>
      <div className="surface rounded-3xl p-5">
        <h2 className="text-xl font-extrabold">Sessions aur devices</h2>
        {store.sessions.length === 0 ? <p className="muted mt-2 text-sm">No sessions yet. Sessions will appear here after login.</p> : null}
        <div className="mt-3 space-y-3">
          {store.sessions.map((s) => {
            const account = store.accounts.find((a) => a.id === s.accountId);
            return (
              <article key={s.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-4">
                <div><p className="font-extrabold">{account?.fullName ?? "Unknown"} , {s.device}</p>
                  <p className="muted text-xs">Login {s.createdAt} | Last activity {s.lastActivityAt} | Expiry {s.expiresAt} | {s.revoked ? "Revoked" : "Active"}{s.suspicious ? " | Suspicious" : ""}</p></div>
                {!s.revoked ? <button className={ghostCls} onClick={() => {
                  store.saveSessions(store.sessions.map((x) => x.id === s.id ? { ...x, revoked: true } : x));
                  store.log("session_revoked", s.accountId, "Session revoke", "warning");
                }}>Logout / Revoke</button> : null}
              </article>);
          })}
        </div>
        <button className={`${btnCls} mt-4`} onClick={() => {
          store.saveSessions(store.sessions.map((s) => ({ ...s, revoked: true })));
          store.log("sessions_revoked", null, "Tamam sessions revoke", "critical");
        }}>Revoke all sessions</button>
      </div>
      <div className="surface rounded-3xl p-5">
        <h2 className="text-xl font-extrabold">Suspicious login aur auth events</h2>
        {store.accounts.map((a) => {
          const signals = suspiciousSignals(store.events, a.id);
          return signals.length ? <p key={a.id} className="mt-2 font-bold text-[#0e7490]">
            {a.fullName}: {signals.join(", ")}. Guardian action: rate limit, temporary lock, admin ko alert.</p> : null;
        })}
        <ul className="mt-3 space-y-2 text-sm">
          {store.events.slice(0, 30).map((e) => (
            <li key={e.id} className="rounded-xl border p-3">
              <strong>{e.type}</strong> <span className="muted">{e.at} , {e.severity}</span><br />{e.detail}</li>))}
          {store.events.length === 0 ? <li className="muted">Abhi koi auth event nahi.</li> : null}
        </ul>
      </div>
    </section>
  );
}
