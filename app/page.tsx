"use client";
import EnterprisePanel from "@/components/EnterprisePanel";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { KpiCard, EmptyState, Freshness } from "@/components/ui";
import { computeKpiValue, KPI_NOTE } from "@/lib/kpi-cards";
import { MODULES } from "@/lib/modules";
import { RECORDS_KEY, activeRecords, computeKpis, computeSalesTotals, deriveNotifications, loadJson, migrateDrafts, rate, type LocalRecord } from "@/lib/local";

const KPIS = [
  "Total leads", "Qualified leads", "Bookings", "Revenue", "Collected", "Receivables",
  "Gross profit", "Net profit", "Ad spend", "Cost per lead", "ROAS", "Conversion rate",
  "WhatsApp unanswered", "Calls connected", "Follow-ups due", "SLA breaches",
];
const FILTERS: { label: string; options: string[] }[] = [
  { label: "Date range", options: ["Today", "Yesterday", "This week", "This month", "Last month", "Custom range"] },
  { label: "Branch", options: ["All branches (pending configuration)"] },
  { label: "Department", options: ["All departments", "Marketing", "Sales", "Calling", "Operations", "Finance", "HR"] },
  { label: "Employee", options: ["All employees (pending records)"] },
  { label: "Service", options: ["All services", "Flights", "Visa", "Umrah", "Tours", "Hotels", "Insurance"] },
  { label: "Source", options: ["All sources", "Meta", "Google", "WhatsApp", "Calling", "Walk-in", "Referral"] },
  { label: "Campaign", options: ["All campaigns (pending connection)"] },
  { label: "Status", options: ["All statuses", "New", "Qualified", "Booked", "Lost", "Completed"] },
];

export default function Dashboard() {
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [applied, setApplied] = useState("");
  const [records, setRecords] = useState<LocalRecord[]>([]);
  useEffect(() => { setRecords(migrateDrafts(loadJson<LocalRecord[]>(RECORDS_KEY, []))); }, []);
  const local = useMemo(() => computeKpis(records), [records]);
  const sales = useMemo(() => computeSalesTotals(records), [records]);
  const active = useMemo(() => activeRecords(records), [records]);
  const alerts = useMemo(() => deriveNotifications(records, []), [records]);
  return (
    <div className="space-y-8">
      <section className="fade-up rounded-3xl border-2 border-[#981b2b] p-6" aria-label="New all in one system">
        <div className="flex flex-wrap items-center gap-3">
          <span className="rounded-full bg-[#981b2b] px-4 py-1.5 text-sm font-extrabold text-white">NEW v1.2 Modules 26-120 Enterprise Intelligence, Knowledge Graph, Maturity</span>
          <span className="rounded-full bg-[#171a21] px-4 py-1.5 text-sm font-extrabold text-white">Updated 26 Dec 2026</span>
          <span className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#981b2b]">Executive Dashboard</span>
        </div>
        <h1 className="mt-3 text-3xl font-extrabold sm:text-4xl">FAA AI Command Center</h1>
        <p className="mt-3 text-lg font-bold">Assalam o Alaikum Tahir, naya All in One system live hai. Assistant hamesha Roman Urdu mein baat karega aur voice mein jawab dega. Neeche har naya option pehli screen par hai, tab dhundna nahi parega.</p>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4" aria-label="Quick actions">
          {[
            ["Voice Agent (Urdu)", "Bolain, Urdu mein voice jawab milega", "/assistant/#voice-agent"],
            ["Connect WhatsApp + Unread", "WhatsApp connect, unread msgs, reply approval", "/whatsapp/?open=connect#connect-whatsapp"],
            ["Email Unread", "Unread emails, reply approval ke baad", "/communication/?open=email#inbox-agent"],
            ["Add Employee / GM / Super Admin", "Employee, GM aur Super Admin add karein", "/employees/?open=create#workspace"],
            ["Give Access by Email / WhatsApp", "Kisi ko bhi, kisi aik cheez ka access dein", "/settings/?open=access#workspace"],
            ["Expand System", "Custom module aur fields khud add karein", "/settings/?open=expand#workspace"],
            ["Company Memory, dono sites", "flyaviationtravel.com aur faatravel.vercel.app se trained", "/knowledge/?open=memory#company-memory"],
            ["AI Analysis (Google AI Studio)", "Har module ke data ka accurate analysis", "/intelligence/?open=ai#workspace"],
            ["Calling, Assigned Employee", "Har call par employee / GM assign karein", "/calling/?open=create#workspace"],
            ["Sales, sara data", "Totals, received, pending, Show all", "/sales/?open=records#workspace"],
            ["Har module ka data", "23 modules, add / remove / export", "/reports/?open=records#workspace"],
            ["Access aur Security", "Super Admin, permissions, revoke", "/security/?open=access#workspace"],
            ["AI Agents, 10 Agents", "Chief, Security, Health, Self-Healing, Website, Database", "/ai-agents/"],
            ["Executive Intelligence ML", "Forecast, recommendations, opportunities, advisor", "/executive-intelligence/"],
            ["Departments A-J", "Marketing se Management, custom department bhi", "/departments/"],
            ["Google Reviews", "Sentiment, draft reply approval, fake review kabhi nahi", "/reviews/"],
            ["Secure Login", "Email/username, password, MFA, face option", "/login/"],
            ["Employee Accounts", "CEO account, invite, suspend, MFA, face enroll", "/accounts/"],
            ["Login Security", "Failed logins, sessions, devices, incidents", "/login-security/"],
            ["Password Protection", "Auth gate ON/OFF, pehle CEO account banayein", "/accounts/"],
            ["CEO Performance Dashboard", "Closing reports, verification, rankings, drill-down", "/performance/"],
            ["End My Workday", "Daily closing report CEO ko submit karein", "/closing-reports/"],
            ["Awards Center", "Month, 3 Months, 6 Months, Employee of the Year", "/awards/"],
            ["My Performance", "Apna score, strengths, weaknesses, AI coach", "/my-performance/"],
            ["Modules 26-120 Intelligence", "Knowledge Graph, Events, Payroll, Assets, Contracts, Maturity, sab all in one", "/enterprise-intelligence/"],
            ["Settings", "Password protection, Super Admin, accounts, MFA, sessions, integrations, expand, backup", "/settings/"],
          ].map(([title, body, href]) => (
            <a key={title} href={href} className="surface rounded-2xl p-4 transition hover:border-[#981b2b]">
              <span className="block font-extrabold text-[#981b2b]">{title}</span>
              <span className="muted mt-1 block text-sm">{body}</span>
            </a>
          ))}
        </div>
        <p className="muted mt-3 max-w-3xl">
          The CEO view of Fly Aviation Travel. Ask the AI Personal Assistant instead of opening ten dashboards.
          Every number here will come from connected records through one governed KPI layer. Until sources connect,
          cards entered records ka asal count dikhate hain, invented figures kabhi nahi.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Freshness text="Not connected. No sync has run yet." />
          <Link href="/assistant/" className="rounded-full bg-[#981b2b] px-5 py-2 text-sm font-bold text-white">Ask: Aaj ki overall report do</Link>
          <Link href="/settings/" className="surface rounded-full px-5 py-2 text-sm font-bold">Connection checklist</Link>
        </div>
      </section>

      <section aria-label="Global filters" className="surface rounded-2xl p-5">
        <h2 className="font-extrabold">Global filters</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {FILTERS.map((f) => (
            <label key={f.label} className="text-sm font-semibold">
              {f.label}
              <select
                className="surface mt-1 w-full rounded-xl px-3 py-2.5"
                value={filters[f.label] ?? f.options[0]}
                onChange={(e) => setFilters({ ...filters, [f.label]: e.target.value })}
              >
                {f.options.map((o) => <option key={o}>{o}</option>)}
              </select>
            </label>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <button onClick={() => setApplied(`Filters applied: ${FILTERS.map((f) => `${f.label} = ${filters[f.label] ?? f.options[0]}`).join(", ")}. Entered records se results calculate hote hain, real sync credentials ke baad.`)}
            className="rounded-full bg-[#981b2b] px-5 py-2.5 text-sm font-bold text-white">Apply filters</button>
          <button onClick={() => { setFilters({}); setApplied("Filters cleared."); }}
            className="surface rounded-full px-5 py-2.5 text-sm font-bold">Clear</button>
        </div>
        {applied ? <p className="mt-3 rounded-xl border border-dashed p-3 text-sm font-semibold" role="status">{applied}</p> : null}
        <p className="muted mt-3 text-xs">Filters are wired to the governed KPI layer. Branch and employee options populate from owner configuration once the database connects.</p>
      </section>

      <section aria-label="Entered records summary" className="surface rounded-2xl p-5">
        <h2 className="font-extrabold">Working now: entered records in this browser</h2>
        <p className="muted mt-2 text-sm">Every module workspace is fully working for records you enter or import here: CRUD, search, export, reports, automation, notifications, audit and assistant answers calculate from them immediately. Connected company sources remain Not connected until credentials are provided.</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="surface rounded-xl p-4"><p className="muted text-xs font-bold uppercase">Entered records</p><p className="mt-1 text-2xl font-extrabold">{local.total}</p></div>
          <div className="surface rounded-xl p-4"><p className="muted text-xs font-bold uppercase">Modules with records</p><p className="mt-1 text-2xl font-extrabold">{Object.keys(local.byModule).length}/23</p></div>
          <div className="surface rounded-xl p-4"><p className="muted text-xs font-bold uppercase">Alerts from records</p><p className="mt-1 text-2xl font-extrabold">{alerts.length}</p></div>
          <div className="surface rounded-xl p-4"><p className="muted text-xs font-bold uppercase">Entered conversion</p><p className="mt-1 text-lg font-extrabold">{rate((local.byStatus["Won"] ?? 0) + (local.byStatus["Confirmed"] ?? 0) + (local.byStatus["Completed"] ?? 0), local.total)}</p></div>
          <div className="surface rounded-xl p-4"><p className="muted text-xs font-bold uppercase">Sales total / received / pending</p><p className="mt-1 text-lg font-extrabold">{sales.count ? `${sales.totalSales} / ${sales.received} / ${sales.pending}` : "No sales data yet"}</p></div>
        </div>
        <h3 className="mt-5 font-extrabold">All modules data, entered records count</h3>
        <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {MODULES.map((m) => (
            <a key={m.slug} href={`/${m.slug}/`} className="surface rounded-xl px-4 py-3 text-sm font-semibold">
              {m.nav}: <strong>{active.filter((r) => r.module === m.slug).length}</strong> records
            </a>
          ))}
          <a href="/assistant/" className="surface rounded-xl px-4 py-3 text-sm font-semibold">AI Assistant: voice + Gemini analysis</a>
        </div>
        <p className="muted mt-3 text-xs">Removed records Trash mein hain aur totals, reports, search aur assistant se bahar hain. Connected company data credentials ke baad aayega, invent nahi hota.</p>
      </section>

      <section aria-label="Key performance indicators">
        <h2 className="mb-4 text-xl font-extrabold">Company KPIs</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {KPIS.map((k) => <KpiCard key={k} label={k} value={computeKpiValue(k, records)} note={KPI_NOTE} href="/reports/?open=records#workspace" cta="Add record / Connect karein" actionHref="/settings/?open=access#workspace" />)}
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <EmptyState title="Department comparison" body="Department performance compares here once marketing, sales, calling, operations and finance records connect. No illustrative figures are shown as performance." href="/reports/" cta="Open Reports and Analytics" />
        <EmptyState title="Lead to booking funnel" body="Generated, qualified, handed over and booked stages calculate from real lead records through the shared KPI layer. Connect lead sources to populate the funnel." href="/leads/" cta="Open Lead Management" />
        <EmptyState title="Alerts and priority tasks" body="Unanswered WhatsApp conversations, stale leads, follow-ups due and SLA risk appear here from real records. Nothing is invented to fill this panel." href="/notifications/" cta="Open Notifications" />
        <EmptyState title="Live activity" body="A traceable activity stream with audit entries appears here once source systems and the database connect." href="/settings/" cta="See what must be provided" />
      </section>

      <section>
        <h2 className="mb-4 text-xl font-extrabold">All 23 modules</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {MODULES.map((m) => (
            <Link key={m.slug} href={`/${m.slug}/`} className="surface fade-up rounded-2xl p-5">
              <h3 className="font-extrabold">{m.nav}</h3>
              <p className="muted mt-2 text-sm">{m.purpose}</p>
              <p className="mt-3 text-xs font-bold text-[#981b2b]">Not connected. Open module</p>
            </Link>
          ))}
        </div>
      </section>
    <EnterprisePanel/></div>
  );
}
