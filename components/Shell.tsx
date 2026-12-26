"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { MODULES } from "@/lib/modules";
import { CUSTOM_MODULES_KEY, type CustomModule } from "@/lib/expand";
import { loadJson } from "@/lib/local";

const NAV = [
  { href: "/", label: "Executive Dashboard" },
  { href: "/assistant/", label: "AI Personal Assistant" },
  ...MODULES.filter((m) => m.slug !== "settings").map((m) => ({ href: `/${m.slug}/`, label: m.nav })),
];

export default function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [dark, setDark] = useState(true);
  const [customNav, setCustomNav] = useState<CustomModule[]>([]);
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    setCustomNav(loadJson<CustomModule[]>(CUSTOM_MODULES_KEY, []));
  }, [dark]);
  // Owner order 26 Dec 2026 21:38 PKT: password protection removed.
  // Dashboard opens directly, no login redirect. Accounts/database code
  // stays dormant; the owner can re-enable the gate later in Accounts.
  const [loggedIn, setLoggedIn] = useState(false);
  const [authChecked, setAuthChecked] = useState(false);
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const gateEnabled = loadJson<boolean>("avada-auth-gate-v2", false);
        if (!gateEnabled) { setLoggedIn(true); setAuthChecked(true); return; }
        const accounts = loadJson<unknown[]>("faa-accounts-v1", []);
        const currentId = loadJson<string | null>("faa-current-session-v1", null);
        const sessions = loadJson<{ id: string; revoked: boolean; expiresAt: string }[]>("faa-sessions-v1", []);
        const localValid = sessions.some((s) => s.id === currentId && !s.revoked && new Date(s.expiresAt) > new Date());
        let serverValid = false;
        if (!localValid) {
          try {
            const res = await fetch("/api/auth", { cache: "no-store" });
            const body = await res.json().catch(() => null) as
              { data?: { authenticated?: boolean } } | null;
            serverValid = Boolean(body?.data?.authenticated);
          } catch { serverValid = false; }
        }
        if (cancelled) return;
        const valid = localValid || serverValid;
        setLoggedIn(valid);
        const isLogin = pathname === "/tahir/" || pathname === "/tahir" || pathname === "/login/" || pathname === "/login";
        // Tahir rule: login se pehle sirf login screen, baqi kuch nazar nahi.
        if (!valid && !isLogin) { window.location.href = "/tahir/"; return; }
        setAuthChecked(true);
      } catch { if (!cancelled) setAuthChecked(true); }
    })();
    return () => { cancelled = true; };
  }, [pathname]);
  async function logout() {
    try { await fetch("/api/auth", { method: "DELETE" }); } catch {}
    try {
      const currentId = loadJson<string | null>("faa-current-session-v1", null);
      const sessions = loadJson<{ id: string; revoked: boolean }[]>("faa-sessions-v1", []);
      localStorage.setItem("faa-sessions-v1", JSON.stringify(sessions.map((x) => x.id === currentId ? { ...x, revoked: true } : x)));
      localStorage.setItem("faa-current-session-v1", JSON.stringify(null));
    } catch {}
    window.location.href = "/";
  }
  const isLoginPage = pathname === "/tahir/" || pathname === "/tahir" || pathname === "/login/" || pathname === "/login";
  if (!authChecked && !isLoginPage) {
    return <main className="flex min-h-screen items-center justify-center p-6" aria-label="Secure login"><div className="text-center"><img src="/logo.svg" alt="AVADA logo" width={64} height={64} className="mx-auto" /><p className="mt-4 text-lg font-extrabold">AVADA</p><p className="muted mt-1 text-sm">Checking secure login...</p></div></main>;
  }
  if (isLoginPage && !loggedIn) {
    return <main className="mx-auto flex min-h-screen max-w-xl items-center px-5 py-8" aria-label="Secure login only">{children}</main>;
  }
  if (!loggedIn) {
    return <main className="flex min-h-screen items-center justify-center p-6" aria-label="Secure login"><div className="text-center"><img src="/logo.svg" alt="AVADA logo" width={64} height={64} className="mx-auto" /><p className="mt-4 text-lg font-extrabold">AVADA</p><a href="/tahir/" className="mt-4 inline-block rounded-full bg-[#0e7490] px-6 py-3 text-sm font-extrabold text-white">Log in</a></div></main>;
  }
  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[280px_1fr]"><a href="#main-content" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-[#0e7490] focus:px-5 focus:py-3 focus:font-extrabold focus:text-white">Skip to main content</a>
      <aside className="bg-[#171a21] text-white lg:sticky lg:top-0 lg:h-screen lg:overflow-y-auto">
        <div className="flex items-center justify-between gap-3 px-5 py-4">
          <Link href="/" className="flex items-center gap-3" aria-label="AVADA home">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.svg" alt="AVADA logo" width={44} height={44} />
            <span>
              <span className="block text-lg font-extrabold tracking-wide">AVADA</span>
              <span className="block text-[11px] uppercase tracking-[0.18em] text-[#c9a227]">One Platform</span>
            </span>
          </Link>
          <button className="min-h-[44px] rounded-lg border border-white/25 px-4 py-2 text-sm font-bold lg:hidden" aria-expanded={open} onClick={() => setOpen(!open)}>
            Menu
          </button>
        </div>
        <p className="px-5 pb-3 text-xs text-white/60">Fly Aviation Travel. One Platform. Total Business Intelligence.</p>
        <nav aria-label="Main" className={`${open ? "block" : "hidden"} px-3 pb-5 lg:block`}>
          {[...NAV, ...customNav.map((m) => ({ href: `/custom/?slug=${m.slug}`, label: `${m.icon}: ${m.name}` })), { href: "/ai-agents/", label: "AI Agents Command Center" }, { href: "/security-center/", label: "Security Center" }, { href: "/system-health/", label: "System Health" }, { href: "/departments/", label: "Departments" }, { href: "/reviews/", label: "Google Reviews" }, { href: "/executive-intelligence/", label: "Executive Intelligence" }, { href: "/enterprise/", label: "Enterprise Intelligence" }, { href: "/briefing/", label: "CEO Daily Briefing" }, { href: "/approvals/", label: "CEO Approval Center" }, { href: "/travel-ops/", label: "Travel Operations" }, { href: "/finance-ledger/", label: "Finance Ledger" }, { href: "/data-quality/", label: "Data Quality Center" }, { href: "/customer-portal/", label: "Customer Portal" }, { href: "/emergency/", label: "Emergency Center" }, { href: "/compliance/", label: "Legal and Compliance" }, { href: "/qa-center/", label: "E2E QA Center" }, { href: "/accounts/", label: "Employee Accounts" }, { href: "/login-security/", label: "Login Security" }, { href: "/performance/", label: "CEO Performance" }, { href: "/closing-reports/", label: "Daily Closing Reports" }, { href: "/awards/", label: "Awards Center" }, { href: "/my-performance/", label: "My Performance" }, { href: "/enterprise-intelligence/", label: "Enterprise Intelligence Center" }, { href: "/modules-93-120/", label: "Advanced Intelligence" }, { href: "/api-docs/", label: "API / Webhook Docs" }, { href: "/implementation/", label: "Implementation Audit" }, { href: "/settings/", label: "Settings" }].map((item) => {
            const active = item.href === "/" ? pathname === "/" : pathname?.startsWith(item.href);
            return (
              <Link key={item.href} href={item.href} onClick={() => setOpen(false)}
                className={`mb-1 block rounded-xl px-3 py-2.5 text-sm font-semibold ${active ? "bg-[#0e7490] text-white" : "text-white/80 hover:bg-white/10"}`}>
                {item.label}
              </Link>
            );
          })}
        </nav>
      </aside>
      <div className="min-w-0">
        <header className="surface sticky top-0 z-10 flex flex-wrap items-center justify-between gap-3 border-x-0 border-t-0 px-5 py-3">
          <div>
            <p className="text-sm font-bold">CEO Command Center</p>
            <p className="muted text-xs">Data freshness: Not connected. No source system is synced yet.</p>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/search/" className="surface rounded-full px-4 py-2 text-sm font-bold">Global Search</Link>
            <Link href="/assistant/" className="rounded-full bg-[#0e7490] px-4 py-2 text-sm font-bold text-white">Ask the AI Assistant</Link>
            <details className="relative"><summary className="surface cursor-pointer list-none rounded-full px-4 py-2 text-sm font-bold">Profile</summary>
              <div className="surface absolute right-0 z-30 mt-2 w-56 rounded-2xl p-2 shadow-xl">
                <Link href="/my-performance/" className="block rounded-xl px-3 py-2 text-sm font-bold">My Performance</Link>
                <Link href="/accounts/" className="block rounded-xl px-3 py-2 text-sm font-bold">Super Admin / Accounts</Link>
                <Link href="/login-security/" className="block rounded-xl px-3 py-2 text-sm font-bold">Sessions / Security</Link>
                <Link href="/settings/" className="block rounded-xl px-3 py-2 text-sm font-extrabold text-[#0e7490]">Settings</Link>
              </div></details>
            {loggedIn ? <button onClick={logout} className="rounded-full bg-[#0e7490] px-4 py-2 text-sm font-bold text-white">Logout</button> : null}
            <button onClick={() => setDark(!dark)} className="surface rounded-full px-4 py-2 text-sm font-bold" aria-label="Toggle dark and light theme">
              {dark ? "Light" : "Dark"}
            </button>
          </div>
        </header>
        <main id="main-content" tabIndex={-1} className="mx-auto max-w-[1400px] px-5 py-6">{children}</main>
        {pathname !== "/assistant/" ? (
          <Link href="/assistant/" aria-label="Open AI Personal Assistant" className="fixed bottom-24 right-4 z-20 rounded-full bg-[#0e7490] px-5 py-3 text-sm font-extrabold text-white shadow-xl lg:bottom-5 lg:right-5">Ask AI</Link>
        ) : null}
        <nav aria-label="Mobile" className="surface fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-x-0 border-b-0 text-center text-[11px] font-extrabold lg:hidden" style={{ paddingBottom: "env(safe-area-inset-bottom)" }}>
          {[["/", "Home"], ["/assistant/", "Voice AI"], ["/leads/", "Leads"], ["/sales/", "Sales"], ["/settings/", "More / Settings"]].map(([href, label]) => (
            <Link key={href} href={href} className={`flex min-h-[56px] items-center justify-center px-1 py-2 ${pathname === href ? "text-[#0e7490]" : ""}`}>{label}</Link>
          ))}
        </nav>
        <footer className="muted px-5 pb-8 text-xs">
          AVADA. One Platform. Total Business Intelligence. Internal system: no customer, employee or finance data is published here. Password protection is OFF by owner order. Accounts and database remain available in Settings.
        </footer>
      </div>
    </div>
  );
}
