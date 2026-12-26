"use client";
import { useEffect, useMemo, useState } from "react";
import { ROLE_PERMISSIONS } from "@/lib/auth";
import { INTEGRATIONS } from "@/lib/integrations";
import { MODULES, REPORT_TYPES } from "@/lib/modules";
import {
  AUDIT_KEY, READ_KEY, RECORDS_KEY, RULES_KEY, STATUSES, assistantLocalAnswer,
  computeKpis, deriveNotifications, downloadFile, filterRecords, generateReport,
  globalSearch, importRecords, loadJson, migrateDrafts, paginate, rate,
  recordsToCsv, runAutomation, saveJson, validateRecord,
  type AuditEntry, type AutomationRule, type LocalRecord,
} from "@/lib/local";

type Props = { slug: string; nav: string; columns: string[]; integrations: string[] };
const inputCls = "surface mt-1 w-full rounded-xl px-4 py-3";
const btnCls = "surface rounded-full px-4 py-2 text-sm font-bold";
const primaryCls = "rounded-full bg-[#981b2b] px-5 py-2.5 text-sm font-bold text-white";

// Fully working workspace for every module. Records entered here persist
// durably in this browser and drive search, KPIs, reports, automation,
// notifications, global search, audit and the assistant. They are labelled
// local workspace data, never connected company data. External sources stay
// honestly Not connected until Tahir provides credentials.
export default function ModuleWorkspace({ slug, nav, integrations }: Props) {
  const [tab, setTab] = useState<"records" | "create" | "tools" | "api">("records");
  const [all, setAll] = useState<LocalRecord[]>([]);
  const [audit, setAudit] = useState<AuditEntry[]>([]);
  const [rules, setRules] = useState<AutomationRule[]>([]);
  const [readIds, setReadIds] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All statuses");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [notice, setNotice] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({ title: "", detail: "", status: "New", owner: "", branch: "", value: "" });
  const [apiState, setApiState] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [apiMessage, setApiMessage] = useState("");
  const [reportType, setReportType] = useState(REPORT_TYPES[0]);
  const [reportText, setReportText] = useState("");
  const [ruleForm, setRuleForm] = useState({ name: "", module: "leads", status: "New", action: "task" as "task" | "notification" });
  const [runLog, setRunLog] = useState<string[]>([]);
  const [role, setRole] = useState("ceo");
  const [globalQuery, setGlobalQuery] = useState("");

  useEffect(() => {
    const loaded = migrateDrafts(loadJson<LocalRecord[]>(RECORDS_KEY, []));
    setAll(loaded); saveJson(RECORDS_KEY, loaded);
    setAudit(loadJson<AuditEntry[]>(AUDIT_KEY, []));
    setRules(loadJson<AutomationRule[]>(RULES_KEY, []));
    setReadIds(loadJson<string[]>(READ_KEY, []));
  }, []);

  const mine = useMemo(() => all.filter((r) => r.module === slug), [all, slug]);
  const visible = useMemo(() => filterRecords(mine, query, statusFilter, sort), [mine, query, statusFilter, sort]);
  const { pageItems, pages, page: safePage } = paginate(visible, page, 10);
  const kpis = useMemo(() => computeKpis(mine), [mine]);
  const notifications = useMemo(() => deriveNotifications(all, readIds), [all, readIds]);

  function persistAll(next: LocalRecord[], action: string, detail: string) {
    setAll(next); saveJson(RECORDS_KEY, next);
    const entry: AuditEntry = { id: String(Date.now()), at: new Date().toISOString(), actor: "Local workspace user", action, module: slug, detail };
    const nextAudit = [entry, ...audit].slice(0, 500);
    setAudit(nextAudit); saveJson(AUDIT_KEY, nextAudit);
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const errs = validateRecord(form);
    setErrors(errs);
    if (Object.keys(errs).length) { setNotice(""); return; }
    const now = new Date().toISOString();
    const value = form.value.trim() === "" ? null : Number(form.value);
    if (editingId) {
      persistAll(all.map((r) => r.id === editingId ? { ...r, ...form, value, updatedAt: now } : r), "record.updated", form.title);
      setNotice("Record updated and saved in this browser. Local workspace data, not connected company data.");
    } else {
      const record: LocalRecord = { id: String(Date.now()), module: slug, ...form, value, createdAt: now, updatedAt: now };
      persistAll([record, ...all], "record.created", form.title);
      setNotice("Record saved in this browser and now drives KPIs, reports, search and notifications here. It is local workspace data until the database connects.");
    }
    setForm({ title: "", detail: "", status: "New", owner: "", branch: "", value: "" });
    setEditingId(null); setTab("records");
  }
  function startEdit(r: LocalRecord) {
    setEditingId(r.id);
    setForm({ title: r.title, detail: r.detail, status: r.status, owner: r.owner, branch: r.branch, value: r.value == null ? "" : String(r.value) });
    setTab("create");
  }
  function remove(r: LocalRecord) {
    if (!window.confirm(`Delete local record "${r.title}"?`)) return;
    persistAll(all.filter((x) => x.id !== r.id), "record.deleted", r.title);
    setNotice("Local record deleted.");
  }
  async function importFile(file: File) {
    const text = await file.text();
    const format = file.name.toLowerCase().endsWith(".json") ? "json" : "csv";
    try {
      const { records, skipped } = importRecords(text, format, slug, new Date().toISOString());
      const ids = new Set(all.map((r) => r.id));
      const fresh = records.filter((r) => !ids.has(r.id));
      persistAll([...fresh, ...all], "records.imported", `${fresh.length} imported, ${skipped} skipped`);
      setNotice(`Import complete: ${fresh.length} records added, ${skipped} skipped (invalid), ${records.length - fresh.length} duplicates ignored.`);
    } catch { setNotice("Import failed: file is not valid CSV or JSON records."); }
  }
  async function checkApi() {
    setApiState("loading"); setApiMessage("");
    try {
      const res = await fetch(`/api/${slug}/`, { headers: { accept: "application/json" } });
      const body = await res.json();
      setApiState("done");
      setApiMessage(`${body.status}: ${body.message} Source: ${body.source}. Last sync: ${body.lastSync}.`);
    } catch { setApiState("error"); setApiMessage("API check failed in this browser. The module workspace itself is working; try again."); }
  }
  function makeReport() {
    const scoped = slug === "reports" || slug === "intelligence" ? all : mine;
    const text = generateReport(reportType, scoped, new Date().toLocaleString());
    setReportText(text);
    persistAll(all, "report.generated", reportType);
  }
  function addRule(e: React.FormEvent) {
    e.preventDefault();
    if (ruleForm.name.trim().length < 3) { setNotice("Rule name needs at least 3 characters."); return; }
    const next = [{ id: String(Date.now()), ...ruleForm, active: true }, ...rules];
    setRules(next); saveJson(RULES_KEY, next);
    setRuleForm({ name: "", module: "leads", status: "New", action: "task" });
    setNotice("Automation rule saved locally. Run it below to execute on entered records.");
  }
  function executeRules() {
    const results = runAutomation(rules, all);
    const now = new Date().toISOString();
    const created: LocalRecord[] = [];
    const log: string[] = [];
    for (const res of results) {
      log.push(`${res.rule}: ${res.matched} matching entered records, ${res.created.length} actions created.`);
      for (const c of res.created) created.push({ id: `${Date.now()}-${created.length}`, module: c.module, title: c.title, detail: `Created by automation rule "${res.rule}" from entered local records.`, status: "Open", owner: "", branch: "", value: null, createdAt: now, updatedAt: now });
    }
    if (!results.length) log.push("No active rules. Add a rule first.");
    setRunLog(log);
    if (created.length) persistAll([...created, ...all], "automation.ran", log.join(" "));
  }

  return (
    <section className="surface rounded-2xl p-6" aria-label={`${nav} workspace`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-extrabold">Working workspace</h2>
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Workspace tabs">
          {([["records", "Records"], ["create", editingId ? "Edit record" : "Create"], ["tools", "Tools"], ["api", "API status"]] as const).map(([t, label]) => (
            <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)}
              className={`rounded-full px-4 py-2 text-sm font-bold ${tab === t ? "bg-[#981b2b] text-white" : "surface"}`}>{label}</button>
          ))}
        </div>
      </div>
      <p className="muted mt-3 text-sm">
        Fully working in this browser: create, edit, delete, search, filter, sort, export, import, reports, automation and audit run on records you enter here.
        Connected company sources ({integrations.join(", ")}) are Not connected until credentials are provided, so external company data stays unavailable, never invented.
      </p>
      <div className="mt-4 grid gap-3 sm:grid-cols-4">
        <div className="surface rounded-xl p-4"><p className="muted text-xs font-bold uppercase">Entered records</p><p className="mt-1 text-2xl font-extrabold">{kpis.total}</p></div>
        <div className="surface rounded-xl p-4"><p className="muted text-xs font-bold uppercase">Open / new</p><p className="mt-1 text-2xl font-extrabold">{(kpis.byStatus["New"] ?? 0) + (kpis.byStatus["Open"] ?? 0)}</p></div>
        <div className="surface rounded-xl p-4"><p className="muted text-xs font-bold uppercase">Completed / won</p><p className="mt-1 text-2xl font-extrabold">{(kpis.byStatus["Completed"] ?? 0) + (kpis.byStatus["Won"] ?? 0) + (kpis.byStatus["Confirmed"] ?? 0)}</p></div>
        <div className="surface rounded-xl p-4"><p className="muted text-xs font-bold uppercase">Entered value total</p><p className="mt-1 text-2xl font-extrabold">{kpis.valueCount ? kpis.valueSum : "No values"}</p></div>
      </div>
      {notice ? <p className="mt-4 rounded-xl border border-dashed p-4 text-sm font-semibold" role="status">{notice}</p> : null}

      {tab === "records" ? (
        <div className="mt-5">
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="text-sm font-semibold">Search records
              <input value={query} onChange={(e) => { setQuery(e.target.value); setPage(1); }} placeholder={`Search ${nav}...`} className={inputCls} /></label>
            <label className="text-sm font-semibold">Status filter
              <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }} className={inputCls}>
                <option>All statuses</option>{STATUSES.map((s) => <option key={s}>{s}</option>)}
              </select></label>
            <label className="text-sm font-semibold">Sort
              <select value={sort} onChange={(e) => setSort(e.target.value)} className={inputCls}>
                <option value="newest">Newest first</option><option value="oldest">Oldest first</option>
                <option value="title">Title A to Z</option><option value="value-desc">Value high to low</option><option value="value-asc">Value low to high</option>
              </select></label>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button className={btnCls} onClick={() => downloadFile(`${slug}-records.csv`, recordsToCsv(visible), "text/csv")}>Export CSV ({visible.length})</button>
            <button className={btnCls} onClick={() => downloadFile(`${slug}-records.json`, JSON.stringify(visible, null, 2), "application/json")}>Export JSON</button>
            <label className={`${btnCls} cursor-pointer`}>Import CSV or JSON
              <input type="file" accept=".csv,.json" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) importFile(f); e.target.value = ""; }} /></label>
            <span className="muted text-sm">Showing {pageItems.length} of {visible.length} entered records. Page {safePage} of {pages}.</span>
            <button className={btnCls} disabled={safePage <= 1} onClick={() => setPage(safePage - 1)}>Previous</button>
            <button className={btnCls} disabled={safePage >= pages} onClick={() => setPage(safePage + 1)}>Next</button>
          </div>
          {visible.length === 0 ? (
            <p className="muted mt-5 rounded-xl border border-dashed p-5 text-center text-sm">
              No entered records{query || statusFilter !== "All statuses" ? " match this search and filter" : " yet in this module"}.
              Use Create to add a real record, or Import CSV/JSON. Connected company records appear only after {integrations.join(", ")} connect.
            </p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead><tr>{["Title", "Status", "Owner", "Branch", "Value", "Updated", "Actions"].map((c) => <th key={c} className="border-b px-3 py-2 font-extrabold">{c}</th>)}</tr></thead>
                <tbody>
                  {pageItems.map((r) => (
                    <tr key={r.id}>
                      <td className="border-b px-3 py-3"><strong>{r.title}</strong><br /><span className="muted">{r.detail}</span></td>
                      <td className="border-b px-3 py-3">{r.status}</td>
                      <td className="border-b px-3 py-3">{r.owner || "Unassigned"}</td>
                      <td className="border-b px-3 py-3">{r.branch || "Not set"}</td>
                      <td className="border-b px-3 py-3">{r.value ?? "No value"}</td>
                      <td className="border-b px-3 py-3">{new Date(r.updatedAt).toLocaleString()}</td>
                      <td className="border-b px-3 py-3"><div className="flex gap-2">
                        <button className={btnCls} onClick={() => startEdit(r)}>Edit</button>
                        <button className={btnCls} onClick={() => remove(r)}>Delete</button>
                      </div></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : null}

      {tab === "create" ? (
        <form onSubmit={submit} className="mt-5 space-y-4" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label className="text-sm font-semibold" htmlFor={`${slug}-title`}>Title</label>
              <input id={`${slug}-title`} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className={inputCls} placeholder={`New ${nav} record title`} />
              {errors.title ? <p className="mt-1 text-sm font-semibold text-[#981b2b]">{errors.title}</p> : null}</div>
            <div><label className="text-sm font-semibold" htmlFor={`${slug}-status`}>Status</label>
              <select id={`${slug}-status`} value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className={inputCls}>
                {STATUSES.map((s) => <option key={s}>{s}</option>)}</select></div>
            <div><label className="text-sm font-semibold" htmlFor={`${slug}-owner`}>Owner / assigned to</label>
              <input id={`${slug}-owner`} value={form.owner} onChange={(e) => setForm({ ...form, owner: e.target.value })} className={inputCls} placeholder="Employee name" /></div>
            <div><label className="text-sm font-semibold" htmlFor={`${slug}-branch`}>Branch</label>
              <input id={`${slug}-branch`} value={form.branch} onChange={(e) => setForm({ ...form, branch: e.target.value })} className={inputCls} placeholder="Branch name (owner to confirm list)" /></div>
            <div><label className="text-sm font-semibold" htmlFor={`${slug}-value`}>Value (amount, count, optional)</label>
              <input id={`${slug}-value`} value={form.value} onChange={(e) => setForm({ ...form, value: e.target.value })} className={inputCls} placeholder="e.g. 50000" inputMode="decimal" />
              {errors.value ? <p className="mt-1 text-sm font-semibold text-[#981b2b]">{errors.value}</p> : null}</div>
          </div>
          <div><label className="text-sm font-semibold" htmlFor={`${slug}-detail`}>Detail</label>
            <textarea id={`${slug}-detail`} value={form.detail} onChange={(e) => setForm({ ...form, detail: e.target.value })} rows={4} className={inputCls} placeholder="Describe the record. No secrets." />
            {errors.detail ? <p className="mt-1 text-sm font-semibold text-[#981b2b]">{errors.detail}</p> : null}</div>
          <div className="flex gap-2">
            <button type="submit" className={primaryCls}>{editingId ? "Save changes" : "Save record"}</button>
            {editingId ? <button type="button" className={btnCls} onClick={() => { setEditingId(null); setForm({ title: "", detail: "", status: "New", owner: "", branch: "", value: "" }); }}>Cancel edit</button> : null}
          </div>
          <p className="muted text-xs">Saved durably in this browser and labelled local workspace data. Database persistence for the whole company activates with DATABASE_URL.</p>
        </form>
      ) : null}

      {tab === "tools" ? (
        <div className="mt-5 space-y-8">
          {(slug === "reports" || slug === "intelligence") ? (
            <div>
              <h3 className="font-extrabold">Generate a report from entered records</h3>
              <div className="mt-3 flex flex-wrap gap-2">
                <select value={reportType} onChange={(e) => setReportType(e.target.value)} className="surface rounded-xl px-4 py-3" aria-label="Report type">
                  {REPORT_TYPES.map((r) => <option key={r}>{r}</option>)}</select>
                <button className={primaryCls} onClick={makeReport}>Generate report</button>
                {reportText ? <button className={btnCls} onClick={() => downloadFile(`${reportType.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.txt`, reportText, "text/plain")}>Download report</button> : null}
                {reportText ? <button className={btnCls} onClick={() => window.print()}>Print</button> : null}
              </div>
              {reportText ? <pre className="surface mt-4 whitespace-pre-wrap rounded-xl p-4 text-sm">{reportText}</pre> : null}
              <p className="muted mt-3 text-sm">Conversion from entered records: {rate((computeKpis(all).byStatus["Won"] ?? 0) + (computeKpis(all).byStatus["Confirmed"] ?? 0) + (computeKpis(all).byStatus["Completed"] ?? 0), all.length)}.</p>
            </div>
          ) : null}

          {slug === "automation" ? (
            <div>
              <h3 className="font-extrabold">Automation rules, executed on entered records</h3>
              <form onSubmit={addRule} className="mt-3 grid gap-3 sm:grid-cols-2">
                <label className="text-sm font-semibold">Rule name<input value={ruleForm.name} onChange={(e) => setRuleForm({ ...ruleForm, name: e.target.value })} className={inputCls} placeholder="e.g. New lead follow-up" /></label>
                <label className="text-sm font-semibold">When module
                  <select value={ruleForm.module} onChange={(e) => setRuleForm({ ...ruleForm, module: e.target.value })} className={inputCls}>
                    {MODULES.map((m) => <option key={m.slug} value={m.slug}>{m.nav}</option>)}</select></label>
                <label className="text-sm font-semibold">Has status
                  <select value={ruleForm.status} onChange={(e) => setRuleForm({ ...ruleForm, status: e.target.value })} className={inputCls}>
                    {STATUSES.map((s) => <option key={s}>{s}</option>)}</select></label>
                <label className="text-sm font-semibold">Then create
                  <select value={ruleForm.action} onChange={(e) => setRuleForm({ ...ruleForm, action: e.target.value as "task" | "notification" })} className={inputCls}>
                    <option value="task">Follow-up task</option><option value="notification">Alert notification</option></select></label>
                <button type="submit" className={primaryCls}>Save rule</button>
              </form>
              <ul className="mt-4 space-y-2">
                {rules.map((r) => (
                  <li key={r.id} className="surface flex flex-wrap items-center justify-between gap-2 rounded-xl px-4 py-3 text-sm">
                    <span><strong>{r.name}</strong>: when {r.module} is {r.status}, create {r.action}. {r.active ? "Active" : "Paused"}</span>
                    <span className="flex gap-2">
                      <button className={btnCls} onClick={() => { const next = rules.map((x) => x.id === r.id ? { ...x, active: !x.active } : x); setRules(next); saveJson(RULES_KEY, next); }}>{r.active ? "Pause" : "Activate"}</button>
                      <button className={btnCls} onClick={() => { const next = rules.filter((x) => x.id !== r.id); setRules(next); saveJson(RULES_KEY, next); }}>Delete</button>
                    </span>
                  </li>
                ))}
              </ul>
              <button className={`${primaryCls} mt-4`} onClick={executeRules}>Run active rules now</button>
              {runLog.length ? <ul className="mt-3 space-y-1 text-sm font-semibold">{runLog.map((l) => <li key={l}>{l}</li>)}</ul> : null}
              <p className="muted mt-2 text-xs">Scheduled and delayed execution needs Redis. Manual execution above is real and logged in Audit.</p>
            </div>
          ) : null}

          {slug === "notifications" ? (
            <div>
              <h3 className="font-extrabold">Notifications from entered records ({notifications.length} unread)</h3>
              {notifications.length === 0 ? <p className="muted mt-3 text-sm">No unread notifications. New, Open, Unanswered and Follow-up due records create notifications here automatically.</p> : (
                <ul className="mt-3 space-y-2">{notifications.map((n) => (
                  <li key={n.id} className="surface flex flex-wrap items-center justify-between gap-2 rounded-xl px-4 py-3 text-sm">
                    <span><strong>{n.priority}</strong>: {n.text} <span className="muted">({n.module})</span></span>
                    <button className={btnCls} onClick={() => { const next = [...readIds, n.id]; setReadIds(next); saveJson(READ_KEY, next); }}>Mark read</button>
                  </li>))}</ul>
              )}
            </div>
          ) : null}

          {slug === "search" ? (
            <div>
              <h3 className="font-extrabold">Global search across all entered records ({all.length})</h3>
              <input value={globalQuery} onChange={(e) => setGlobalQuery(e.target.value)} placeholder="Search every module..." className={inputCls} aria-label="Global search" />
              <ul className="mt-3 space-y-2">
                {globalSearch(all, globalQuery).slice(0, 50).map((r) => (
                  <li key={r.id} className="surface rounded-xl px-4 py-3 text-sm"><strong>{r.title}</strong> <span className="muted">{r.module} | {r.status} | {r.owner || "Unassigned"}</span><br /><span className="muted">{r.detail}</span></li>
                ))}
              </ul>
              {globalQuery && globalSearch(all, globalQuery).length === 0 ? <p className="muted mt-3 text-sm">No entered records match. Connected database search activates with DATABASE_URL.</p> : null}
            </div>
          ) : null}

          {slug === "audit" ? (
            <div>
              <h3 className="font-extrabold">Audit log of local actions ({audit.length})</h3>
              <button className={`${btnCls} mt-3`} onClick={() => downloadFile("faa-audit-log.csv", ["at,actor,action,module,detail", ...audit.map((a) => [a.at, a.actor, a.action, a.module, `"${a.detail.replace(/"/g, '""')}"`].join(","))].join("\n"), "text/csv")}>Export audit CSV</button>
              <ul className="mt-3 space-y-2">{audit.slice(0, 50).map((a) => (
                <li key={a.id} className="surface rounded-xl px-4 py-3 text-sm"><strong>{a.action}</strong> in {a.module}: {a.detail}<br /><span className="muted">{new Date(a.at).toLocaleString()} by {a.actor}</span></li>
              ))}</ul>
              {audit.length === 0 ? <p className="muted mt-3 text-sm">No local actions yet. Create, edit, import, report and automation actions are logged here.</p> : null}
            </div>
          ) : null}

          {slug === "security" ? (
            <div>
              <h3 className="font-extrabold">Role and permission explorer</h3>
              <label className="mt-3 block text-sm font-semibold">Role
                <select value={role} onChange={(e) => setRole(e.target.value)} className={inputCls}>
                  {Object.keys(ROLE_PERMISSIONS).map((r) => <option key={r} value={r}>{r.replace("_", " ")}</option>)}
                </select></label>
              <p className="muted mt-3 text-sm">Permissions for {role.replace("_", " ")}: {ROLE_PERMISSIONS[role as keyof typeof ROLE_PERMISSIONS].join(", ")}.</p>
              <p className="muted mt-1 text-sm">Production login, MFA and server enforcement need AUTH_SECRET, AUTH_URL and the confirmed user list from Tahir. Nothing here grants access.</p>
            </div>
          ) : null}

          {slug === "settings" ? (
            <div>
              <h3 className="font-extrabold">Exact owner actions to connect real company data</h3>
              <ul className="mt-3 space-y-2">{INTEGRATIONS.map((i) => (
                <li key={i.id} className="surface rounded-xl px-4 py-3 text-sm"><strong>{i.name}</strong>: Not connected. Tahir must provide: {i.ownerMustProvide}. Variables: {i.envVars.join(", ")}.</li>
              ))}</ul>
            </div>
          ) : null}

          {slug === "knowledge" ? (
            <div>
              <h3 className="font-extrabold">Knowledge search over entered documents</h3>
              <p className="muted mt-2 text-sm">Add documents as records in this module, then search them in Records. Assistant answers cite entered knowledge only; semantic indexing needs storage, database and LLM credentials.</p>
              <p className="mt-2 text-sm font-semibold">{assistantLocalAnswer("knowledge", "Company Knowledge Brain", all) ?? "No knowledge documents entered yet."}</p>
            </div>
          ) : null}

          {!["reports", "intelligence", "automation", "notifications", "search", "audit", "security", "settings", "knowledge"].includes(slug) ? (
            <div>
              <h3 className="font-extrabold">{nav} summary from entered records</h3>
              <p className="mt-2 text-sm font-semibold">{assistantLocalAnswer(slug, nav, all) ?? `No ${nav} records entered yet. Create records and this summary, KPIs, reports, notifications and assistant answers calculate from them immediately.`}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <button className={primaryCls} onClick={() => { setReportType(REPORT_TYPES[0]); setReportText(generateReport(`${nav} summary`, mine, new Date().toLocaleString())); }}>Generate {nav} report</button>
                {reportText ? <button className={btnCls} onClick={() => downloadFile(`${slug}-report.txt`, reportText, "text/plain")}>Download report</button> : null}
              </div>
              {reportText ? <pre className="surface mt-4 whitespace-pre-wrap rounded-xl p-4 text-sm">{reportText}</pre> : null}
            </div>
          ) : null}
        </div>
      ) : null}

      {tab === "api" ? (
        <div className="mt-5">
          <p className="muted text-sm">Live check of this module API endpoint. It returns source, freshness, last sync and missing sources.</p>
          <button onClick={checkApi} disabled={apiState === "loading"} className="mt-4 rounded-full bg-[#171a21] px-6 py-3 font-bold text-white disabled:opacity-60">
            {apiState === "loading" ? "Checking..." : "Check API status"}</button>
          {apiMessage ? <p className="mt-4 rounded-xl border border-dashed p-4 text-sm font-semibold" role="status">{apiMessage}</p> : null}
        </div>
      ) : null}
    </section>
  );
}
