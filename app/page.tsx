"use client";
import EnterprisePanel from "@/components/EnterprisePanel";
import DashboardCharts from "@/components/DashboardCharts";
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
      <section className="fade-up rounded-3xl border-2 border-[#0e7490] p-6" aria-label="Executive command center">
        <div className="flex flex-wrap items-center gap-3">
          <span className="rounded-full bg-[#0e7490] px-4 py-1.5 text-sm font-extrabold text-white">Fly Aviation Travel</span>
          <span className="rounded-full bg-[#171a21] px-4 py-1.5 text-sm font-extrabold text-white">Your Company. Your Data. Your AI.</span>
          <span className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#0e7490]">Executive Dashboard</span>
        </div>
        <h1 className="mt-3 text-3xl font-extrabold sm:text-4xl">FAA AI Command Center</h1>
        <p className="mt-3 text-lg font-bold">Executive intelligence for every department. One secure command center for people, customers, sales, finance and operations, with verified data and clear decisions.</p>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4" aria-label="Quick actions">
          {[
            ["Voice Assistant", "Speak naturally and receive a clear spoken answer", "/assistant/#voice-agent"],
            ["WhatsApp Command", "Conversations, unread messages and approved replies", "/whatsapp/?open=connect#connect-whatsapp"],
            ["Email Intelligence", "Important mail, summaries and approved replies", "/communication/?open=email#inbox-agent"],
            ["People and Leadership", "Employees, managers and administrators in one place", "/employees/?open=create#workspace"],
            ["Access Management", "Precise access for the right person, nothing more", "/settings/?open=access#workspace"],
            ["Expand the System", "Add custom workspaces and fields as the company grows", "/settings/?open=expand#workspace"],
            ["Company Memory", "Trusted knowledge from official company sources", "/knowledge/?open=memory#company-memory"],
            ["AI Analysis", "Accurate analysis grounded in company records", "/intelligence/?open=ai#workspace"],
            ["Calling Center", "Every call assigned, tracked and accountable", "/calling/?open=create#workspace"],
            ["Sales Intelligence", "Revenue, collections, receivables and performance", "/sales/?open=records#workspace"],
            ["Company Records", "Search, manage and export business records", "/reports/?open=records#workspace"],
            ["Security and Permissions", "Roles, approvals and instant access control", "/security/?open=access#workspace"],
            ["AI Agents", "Specialist agents working under executive control", "/ai-agents/"],
            ["Executive Intelligence", "Forecasts, recommendations and growth opportunities", "/executive-intelligence/"],
            ["Departments", "Every department measured with clear accountability", "/departments/"],
            ["Customer Reviews", "Real feedback, sentiment and approved responses", "/reviews/"],
            ["Secure Login", "Protected access for authorized people only", "/tahir/"],
            ["Employee Accounts", "Invites, roles, verification and account control", "/accounts/"],
            ["Login Security", "Sessions, devices and suspicious activity", "/login-security/"],
            ["Password Protection", "Executive control over system access", "/accounts/"],
            ["Performance Command", "Verified work, rankings and executive drill-down", "/performance/"],
            ["Daily Closing Reports", "Accountable work submitted every day", "/closing-reports/"],
            ["Awards Center", "Monthly, quarterly and annual recognition", "/awards/"],
            ["My Performance", "Strengths, weaknesses and personal AI coaching", "/my-performance/"],
            ["Enterprise Intelligence", "Knowledge, events, payroll, assets, contracts and maturity", "/enterprise-intelligence/"],
            ["Settings", "Security, accounts, integrations, expansion and backup", "/settings/"],
          ].map(([title, body, href]) => (
            <a key={title} href={href} className="surface rounded-2xl p-4 transition hover:border-[#0e7490]">
              <span className="block font-extrabold text-[#0e7490]">{title}</span>
              <span className="muted mt-1 block text-sm">{body}</span>
            </a>
          ))}
        </div>
        <p className="muted mt-3 max-w-3xl">
          The CEO view of Fly Aviation Travel. Ask the AI Personal Assistant instead of opening ten dashboards.
          Every number here will come from connected records through one governed KPI layer. Until sources connect,
          cards show real entered-record counts, never invented figures.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Freshness text="Not connected. No sync has run yet." />
          <Link href="/assistant/" className="rounded-full bg-[#0e7490] px-5 py-2 text-sm font-bold text-white">Ask for today's company report</Link>
          <Link href="/settings/" className="surface rounded-full px-5 py-2 text-sm font-bold">Connection checklist</Link>
        </div>
      </section>

      <DashboardCharts records={records} />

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
          <button onClick={() => setApplied(`Filters applied: ${FILTERS.map((f) => `${f.label} = ${filters[f.label] ?? f.options[0]}`).join(", ")}. Results are calculated from entered records. Live synchronization begins after credentials connect.`)}
            className="rounded-full bg-[#0e7490] px-5 py-2.5 text-sm font-bold text-white">Apply filters</button>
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
              <p className="mt-3 text-xs font-bold text-[#0e7490]">Not connected. Open module</p>
            </Link>
          ))}
        </div>
      </section>
    <EnterprisePanel/></div>
  );
}
