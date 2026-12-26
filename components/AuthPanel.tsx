"use client";
import { useEffect, useRef, useState } from "react";
import {
  ACCOUNTS_KEY, SESSIONS_KEY, AUTH_EVENTS_KEY, AUTH_GATE_KEY, CURRENT_SESSION_KEY,
  AUTH_ROLES, FACE_PROVIDER_STATUS, LOGIN_ERROR, RECOVERY_MESSAGE, ROLE_AREAS,
  authStats, faceEnrollmentAllowed, generateBackupCodes, generateTotpSecret,
  hashPassword, isLocked, makeExpiringToken, passkeyAvailable, passwordStrength,
  registerFailure, sha256Hex, suspiciousSignals, throttleDelayMs, tokenExpired,
  totpUri, uid, validateAccountInput, verifyPassword, verifyTotp,
  buildSuperAdminAccount, newSession, validateSuperAdminSetup,
  type Account, type AuthEvent, type AuthRole, type Session,
} from "@/lib/auth28";
import { loadJson, saveJson } from "@/lib/local";

const inputCls = "surface mt-1 w-full rounded-xl px-3 py-2.5";
const btnCls = "rounded-full bg-[#981b2b] px-5 py-2.5 text-sm font-extrabold text-white disabled:opacity-50";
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
  const [remember, setRemember] = useState(false);
  const [totp, setTotp] = useState("");
  const [needTotp, setNeedTotp] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [mode, setMode] = useState<"login" | "forgot" | "reset">("login");
  const [resetToken, setResetToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const videoRef = useRef<HTMLVideoElement>(null);
  const [cameraOn, setCameraOn] = useState(false);
  const [setup, setSetup] = useState({ fullName: "", email: "", username: "", password: "", confirm: "" });
  const [recoveryCodes, setRecoveryCodes] = useState<string[]>([]);
  async function createSuperAdmin() {
    const errors = validateSuperAdminSetup(setup, store.accounts);
    if (Object.keys(errors).length) { setMessage(Object.values(errors).join(". ")); return; }
    setBusy(true);
    const { account, recoveryCodes: codes } = await buildSuperAdminAccount(setup);
    const session = newSession(account.id, true);
    store.saveAccounts([account]); store.saveSessions([session]);
    saveJson(CURRENT_SESSION_KEY, session.id); store.saveGate(true);
    store.log("super_admin_created", account.id, "First-run Super Admin setup, password protection ON", "critical");
    setRecoveryCodes(codes); setBusy(false);
    setMessage("Super Admin login ban gaya, password protection ON ho gayi hai. Neeche recovery codes sirf aik bar dikhenge, copy ya download karke mehfooz rakhein. Phir Dashboard kholein. Logout ke baad har internal page login mangega.");
  }
  function downloadCodes() {
    const blob = new Blob([`FAA AI Command Center recovery codes\n${recoveryCodes.join("\n")}\nMehfooz rakhein, kisi ko na dein.`], { type: "text/plain" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "faa-recovery-codes.txt"; a.click();
  }

  const findAccount = () => store.accounts.find((a) =>
    a.email.toLowerCase() === identifier.trim().toLowerCase() ||
    a.username.toLowerCase() === identifier.trim().toLowerCase());

  async function login() {
    setBusy(true); setMessage("");
    const account = findAccount();
    await new Promise((r) => setTimeout(r, account ? throttleDelayMs(account.failedAttempts) : 800));
    if (!account || account.status !== "active" || isLocked(account) ||
        !(await verifyPassword(password, account.passwordSalt, account.passwordHash))) {
      if (account) {
        const updated = registerFailure(account);
        store.saveAccounts(store.accounts.map((a) => a.id === account.id ? updated : a));
        store.log("login_failed", account.id,
          isLocked(updated) ? "Account temporarily locked after repeated failures" : "Failed login attempt",
          isLocked(updated) ? "critical" : "warning");
      } else store.log("login_failed", null, "Failed login, unknown identifier", "warning");
      setMessage(isLocked(account ?? ({} as Account))
        ? "Account temporarily locked hai. Kuch dair baad try karein ya administrator se rabta karein."
        : LOGIN_ERROR);
      setBusy(false); return;
    }
    if (account.totpSecret && !needTotp) { setNeedTotp(true); setMessage("Authenticator app ka 6-digit code likhein."); setBusy(false); return; }
    if (account.totpSecret && !(await verifyTotp(account.totpSecret, totp))) {
      store.log("mfa_failed", account.id, "MFA code ghalat", "warning");
      setMessage("MFA code ghalat hai."); setBusy(false); return;
    }
    const session: Session = {
      id: uid(), accountId: account.id, ...deviceInfo(),
      createdAt: new Date().toISOString(), lastActivityAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + (remember ? 30 : 1) * 86400000).toISOString(),
      rememberDevice: remember, revoked: false, suspicious: false,
    };
    store.saveSessions([session, ...store.sessions]);
    saveJson(CURRENT_SESSION_KEY, session.id);
    store.saveAccounts(store.accounts.map((a) => a.id === account.id
      ? { ...a, failedAttempts: 0, lockedUntil: null, lastLoginAt: new Date().toISOString() } : a));
    store.log("login_success", account.id, `${account.fullName} (${account.role}) login`);
    setMessage(account.forcePasswordChange
      ? "Login ho gaya. Administrator ne password change lazmi kiya hai, Accounts page se naya password set karein."
      : `Assalam o Alaikum ${account.fullName}, login ho gaya. Dashboard khul raha hai.`);
    setBusy(false);
    setTimeout(() => { window.location.href = "/"; }, 900);
  }

  async function forgot() {
    const account = findAccount();
    if (account) {
      const { token, tokenHash, expiresAt } = await makeExpiringToken(1);
      store.saveAccounts(store.accounts.map((a) => a.id === account.id
        ? { ...a, resetTokenHash: tokenHash, resetExpiresAt: expiresAt } : a));
      store.log("password_recovery_requested", account.id, "Recovery token created, 1 hour expiry", "warning");
      setMessage(`${RECOVERY_MESSAGE} Local workspace test token (email connect hone par ye screen par nahi dikhega): ${token}`);
    } else setMessage(RECOVERY_MESSAGE);
    setMode("reset");
  }

  async function reset() {
    const account = findAccount();
    const strength = passwordStrength(newPassword);
    if (!account || tokenExpired(account.resetExpiresAt) ||
        (await sha256Hex(resetToken.trim())) !== account.resetTokenHash) {
      setMessage("Recovery link/token invalid ya expire ho gaya hai."); return;
    }
    if (strength.label === "Weak") { setMessage(`Password weak hai: ${strength.problems.join(", ")}`); return; }
    const { hash, salt } = await hashPassword(newPassword);
    if (account.passwordHistory.includes(hash)) { setMessage("Purana password dobara istemal nahi ho sakta."); return; }
    store.saveAccounts(store.accounts.map((a) => a.id === account.id ? {
      ...a, passwordHash: hash, passwordSalt: salt,
      passwordHistory: [account.passwordHash, ...account.passwordHistory].slice(0, 5),
      resetTokenHash: null, resetExpiresAt: null, failedAttempts: 0, lockedUntil: null,
      forcePasswordChange: false,
    } : a));
    store.saveSessions(store.sessions.map((s) => s.accountId === account.id ? { ...s, revoked: true } : s));
    store.log("password_reset", account.id, "Password reset, tamam sessions revoke", "warning");
    setMessage("Password change ho gaya, purani sessions band kar di gayi hain. Ab login karein.");
    setMode("login");
  }

  async function startCamera() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      if (videoRef.current) { videoRef.current.srcObject = stream; setCameraOn(true); }
      store.log("face_failed", findAccount()?.id ?? null,
        "Face login try: provider not connected, identity verify nahi hui", "warning");
      setMessage(`${FACE_PROVIDER_STATUS} Password + MFA se login karein.`);
    } catch { setMessage("Camera permission nahi mili. Password + MFA se login karein."); }
  }

  return (
    <section className="mx-auto max-w-xl space-y-5" aria-label="Secure login">
      <div className="surface rounded-3xl border-2 border-[#981b2b] p-6">
        <img src="/logo.svg" alt="FAA logo" width={64} height={64} className="mx-auto" /><p className="mt-3 text-center text-xs font-extrabold uppercase tracking-[0.18em] text-[#981b2b]">Secure Login</p>
        <h1 className="mt-2 text-3xl font-extrabold">FAA Secure Login</h1>
        <p className="muted mt-2 text-sm">Fly Aviation Travel, AI Command Center. Har employee ka apna account. Accounts abhi browser-local vault mein hain jab tak database aur auth server connect na hon. Password kabhi plain text mein save nahi hota.</p>
        {store.accounts.length === 0 ? (
          <div className="mt-4 space-y-3 rounded-2xl border-2 border-[#981b2b] p-4">
            <h2 className="text-xl font-extrabold">Create Super Admin Login</h2>
            <p className="text-sm font-bold">Assalam o Alaikum Tahir, aap Super Admin hain. Sirf aik bar apna login banayein: naam, email, username aur strong password. Password chat mein kabhi na bhejein, yahin likhein. Banate hi password protection ON ho jayegi, phir har bar login hoga. Ye login abhi is browser mein mehfooz hash ke sath save hoga, server database connect hone par company-wide hoga.</p>
            {([["fullName","Apna naam"],["email","Email"],["username","Username"]] as const).map(([k,label])=>(
              <label key={k} className="block text-sm font-bold">{label}<input className={inputCls} value={setup[k]} onChange={(e)=>setSetup({...setup,[k]:e.target.value})} autoComplete={k==="email"?"email":"username"} /></label>))}
            <label className="block text-sm font-bold">Strong password
              <span className="flex gap-2"><input className={inputCls} type={showPw?"text":"password"} value={setup.password} onChange={(e)=>setSetup({...setup,password:e.target.value})} autoComplete="new-password" />
              <button type="button" className={`${ghostCls} mt-1 shrink-0`} onClick={()=>setShowPw(!showPw)}>{showPw?"Hide":"Show"}</button></span>
              <span className="muted text-xs">Strength: {passwordStrength(setup.password).label}. {passwordStrength(setup.password).problems.join(", ")}</span></label>
            <label className="block text-sm font-bold">Password dobara likhein (confirm)
              <input className={inputCls} type={showPw?"text":"password"} value={setup.confirm} onChange={(e)=>setSetup({...setup,confirm:e.target.value})} autoComplete="new-password" /></label>
            <button className={btnCls} disabled={busy} onClick={createSuperAdmin}>{busy?"Login ban raha hai...":"Create Super Admin Login aur Protection ON karein"}</button>
          </div>) : null}
        {recoveryCodes.length ? (
          <div className="mt-4 space-y-3 rounded-2xl bg-[#171a21] p-4 text-white">
            <h2 className="text-lg font-extrabold">Recovery codes, sirf aik bar</h2>
            <p className="text-sm font-bold">Warning: ye codes dobara nahi dikhenge. Copy ya download karke mehfooz jagah rakhein, kisi ko na dein. Password bhool jayein to ye kaam ayenge.</p>
            <p className="break-all font-mono text-sm">{recoveryCodes.join("  ")}</p>
            <div className="flex flex-wrap gap-2">
              <button className={ghostCls} onClick={()=>{navigator.clipboard?.writeText(recoveryCodes.join("\n"));setMessage("Recovery codes copy ho gaye.");}}>Copy codes</button>
              <button className={ghostCls} onClick={downloadCodes}>Download codes</button>
              <a className={btnCls} href="/">Dashboard kholein</a>
              <a className={ghostCls} href="/accounts/">Employee accounts banayein</a>
            </div>
          </div>) : null}
        <div className="mt-5 space-y-4">
          <label className="block text-sm font-bold">Company email ya username
            <input className={inputCls} value={identifier} onChange={(e) => setIdentifier(e.target.value)} autoComplete="username" /></label>
          {mode === "login" ? (<>
            <label className="block text-sm font-bold">Password
              <span className="flex gap-2">
                <input className={inputCls} type={showPw ? "text" : "password"} value={password}
                  onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
                <button type="button" className={`${ghostCls} mt-1 shrink-0`} onClick={() => setShowPw(!showPw)}>
                  {showPw ? "Hide" : "Show"}</button>
              </span></label>
            {needTotp ? (
              <label className="block text-sm font-bold">Two-factor code (authenticator app)
                <input className={inputCls} inputMode="numeric" value={totp} onChange={(e) => setTotp(e.target.value)} /></label>) : null}
            <label className="flex items-center gap-2 text-sm font-bold">
              <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
              Remember this device (30 din session)</label>
            <div className="flex flex-wrap gap-3">
              <button className={btnCls} disabled={busy} onClick={login}>{busy ? "Verify ho raha hai..." : "Secure Login"}</button>
              <button className={ghostCls} onClick={startCamera}>Face Verification</button>
              <button className={ghostCls} onClick={() => setMode("forgot")}>Forgot password</button>
            </div>
            {cameraOn ? <video ref={videoRef} autoPlay muted playsInline className="w-full rounded-2xl" aria-label="Camera preview" /> : null}
            <p className="muted text-xs">{FACE_PROVIDER_STATUS}</p>
          </>) : mode === "forgot" ? (<>
            <button className={btnCls} onClick={forgot}>Recovery link tayyar karein</button>
            <button className={ghostCls} onClick={() => setMode("login")}>Wapas login</button>
          </>) : (<>
            <label className="block text-sm font-bold">Recovery token
              <input className={inputCls} value={resetToken} onChange={(e) => setResetToken(e.target.value)} /></label>
            <label className="block text-sm font-bold">Naya password
              <input className={inputCls} type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} autoComplete="new-password" /></label>
            <p className="muted text-xs">Strength: {passwordStrength(newPassword).label}. {passwordStrength(newPassword).problems.join(", ")}</p>
            <button className={btnCls} onClick={reset}>Password reset karein</button>
            <button className={ghostCls} onClick={() => setMode("login")}>Wapas login</button>
          </>)}
          {message ? <p role="status" className="rounded-2xl bg-[#171a21] p-4 text-sm font-bold text-white">{message}</p> : null}
        </div>
      </div>
    </section>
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
      setMessage(`Password weak hai: ${strength.problems.join(", ")}`); return;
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
    if (invite) setInviteLink(`${window.location.origin}/login/?invite=${invite.token}`);
    setMessage(inviteOnly
      ? "Invite tayyar hai, 72 ghante valid. Link email/WhatsApp se bhejein, account tab active hoga jab employee identity verify karke password set kare."
      : `${account.fullName} ka account ban gaya. Ab Login page se login karein.`);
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
    setMessage(`MFA secret: ${secret}. Authenticator app mein ye URI add karein: ${totpUri(secret, account.email)}. Backup codes neeche hain, mehfooz jagah likh lein, dobara nahi dikhenge.`);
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
    setMessage(`Enrollment record ho gaya. ${FACE_PROVIDER_STATUS} Raw face image save nahi hui, sirf hashed template placeholder hai.`);
  }

  const stats = authStats(store.accounts, store.sessions, store.events);
  return (
    <section className="space-y-6" aria-label="Account management">
      <header>
        <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#981b2b]">Module 28</p>
        <h1 className="mt-1 text-3xl font-extrabold">Employee Accounts aur Access</h1>
        <p className="muted mt-2 max-w-3xl text-sm">CEO/administrator accounts banata hai, public registration band hai. Accounts browser-local vault mein hain jab tak database/auth server connect na ho. Password salted hash mein save hota hai, plain text kabhi nahi.</p>
      </header>

      <div className="surface rounded-3xl border-2 border-[#981b2b] p-5">
        <h2 className="text-xl font-extrabold">Password protection (auth gate)</h2>
        <p className="muted mt-1 text-sm">Super Admin setup karte hi ye khud ON ho jati hai. Logout ke baad internal pages login mangenge. ON hone par internal pages login par redirect honge is browser mein. Server-side enforcement database/auth credentials ke baad.</p>
        <p className="mt-2 font-extrabold">Status: {store.gate ? "ON, login lazmi hai" : "OFF"}</p>
        <button className={`${btnCls} mt-3`} disabled={!store.gate && !store.accounts.some((a) => a.status === "active" && (a.role === "CEO" || a.role === "Super Admin"))}
          onClick={() => { store.saveGate(!store.gate);
            store.log("auth_gate_changed", null, `Auth gate ${!store.gate ? "ON" : "OFF"}`, "critical"); }}>
          {store.gate ? "Password protection OFF karein" : "Password protection ON karein"}</button>
        {!store.accounts.some((a) => a.status === "active" && (a.role === "CEO" || a.role === "Super Admin"))
          ? <p className="muted mt-2 text-xs">ON karne ke liye pehle active CEO ya Super Admin account zaroori hai.</p> : null}
      </div>

      <form className="surface grid gap-4 rounded-3xl p-5 sm:grid-cols-2" onSubmit={(e) => e.preventDefault()}>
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
          <button className={btnCls} onClick={() => create(false)}>Account banayein</button>
          <button className={ghostCls} onClick={() => create(true)}>Invite link banayein (72 ghante)</button>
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
          {store.accounts.length === 0 ? <p className="muted text-sm">Abhi koi account nahi. Upar se pehla CEO account banayein.</p> : null}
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
                <button className={ghostCls} onClick={async () => { const st=passwordStrength(form.password); if(st.label==="Weak"){setMessage(`Naya password upar Password field mein strong likhein: ${st.problems.join(", ")}`);return;} const {hash,salt}=await hashPassword(form.password); patch(a.id,{passwordHash:hash,passwordSalt:salt,passwordHistory:[a.passwordHash,...a.passwordHistory].slice(0,5),forcePasswordChange:false,failedAttempts:0,lockedUntil:null},"password_changed",a.fullName); setMessage(`${a.fullName} ka password change ho gaya.`); }}>Change password (upar field se)</button>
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
        <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#981b2b]">Module 28, Cybersecurity Guardian</p>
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
        {store.sessions.length === 0 ? <p className="muted mt-2 text-sm">Abhi koi session nahi. Login karne par session yahan aayega.</p> : null}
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
        }}>Tamam sessions revoke karein</button>
      </div>
      <div className="surface rounded-3xl p-5">
        <h2 className="text-xl font-extrabold">Suspicious login aur auth events</h2>
        {store.accounts.map((a) => {
          const signals = suspiciousSignals(store.events, a.id);
          return signals.length ? <p key={a.id} className="mt-2 font-bold text-[#981b2b]">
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
