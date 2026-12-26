"use client";
import { useMemo, useState } from "react";
import { AGENTS, CONTROLS_SCAN, PRODUCTION_READINESS, inventory, verifiedCompletion } from "@/lib/ultimate-audit";

export default function ImplementationPage() {
  const [filter, setFilter] = useState("ALL");
  const [query, setQuery] = useState("");
  const items = useMemo(() => inventory().filter((i) =>
    (filter === "ALL" || i.status === filter) &&
    (`${i.module} ${i.name}`.toLowerCase().includes(query.toLowerCase()))), [filter, query]);
  const completion = verifiedCompletion();
  const exportCsv = () => {
    const rows = [["Module", "Name", "Status", "Tracker", "Frontend", "Backend", "Database", "API", "Permissions", "Integration", "Tests", "Dependency", "Evidence"],
      ...items.map((i) => [i.module, i.name, i.status, i.tracker, i.frontend, i.backend, i.database, i.api, i.permissions, i.integration, i.tests, i.dependency, i.evidence])];
    const csv = rows.map((r) => r.map((c) => `"${String(c).replaceAll('"', '""')}"`).join(",")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = "faa-implementation-audit.csv"; a.click(); URL.revokeObjectURL(a.href);
  };
  return (
    <main className="mx-auto max-w-7xl p-4 sm:p-6">
      <h1 className="text-2xl font-extrabold">Implementation Audit Dashboard</h1>
      <p className="mt-1 text-sm opacity-80">Evidence-based status for all 120 modules. Verified completion counts tested working modules only, never UI pages.</p>
      <section className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4" aria-label="Completion summary">
        <div className="rounded-2xl border p-4"><p className="text-3xl font-extrabold">{completion.verifiedPercent}%</p><p className="text-sm">Verified completion ({completion.fully}/{completion.total})</p></div>
        {Object.entries(completion.counts).map(([k, v]) => (
          <div key={k} className="rounded-2xl border p-4"><p className="text-3xl font-extrabold">{v}</p><p className="text-sm">{k}</p></div>
        ))}
      </section>
      <section className="mt-4 rounded-2xl border p-4" aria-label="Production readiness">
        <h2 className="font-extrabold">{PRODUCTION_READINESS.decision}</h2>
        <p className="mt-1 text-sm">{PRODUCTION_READINESS.reason}</p>
        <p className="mt-2 text-sm"><strong>Blockers:</strong> {PRODUCTION_READINESS.blockers.join(", ")}</p>
        <p className="mt-2 text-sm">Controls scan: {CONTROLS_SCAN.pages} pages, {CONTROLS_SCAN.apiRoutes} API routes, {CONTROLS_SCAN.buttons} buttons, {CONTROLS_SCAN.inputs} inputs, empty handlers {CONTROLS_SCAN.emptyHandlers}, dead hash links {CONTROLS_SCAN.deadHashLinks}. AI agents governed: {AGENTS.length}.</p>
      </section>
      <div className="mt-4 flex flex-wrap gap-2">
        <label className="text-sm">Search <input aria-label="Search modules" value={query} onChange={(e) => setQuery(e.target.value)} className="rounded-lg border px-3 py-2" placeholder="Module number or name" /></label>
        <label className="text-sm">Status <select aria-label="Filter by status" value={filter} onChange={(e) => setFilter(e.target.value)} className="rounded-lg border px-3 py-2">
          {["ALL", "FULLY WORKING", "PARTIALLY WORKING", "BLOCKED"].map((s) => <option key={s}>{s}</option>)}
        </select></label>
        <button onClick={exportCsv} className="rounded-lg bg-[#0e7490] px-4 py-2 font-bold text-white">Export CSV</button>
        <button onClick={() => window.print()} className="rounded-lg border px-4 py-2 font-bold">Print / PDF</button>
      </div>
      <p className="mt-3 text-sm" role="status">Showing {items.length} modules</p>
      <div className="mt-2 overflow-x-auto rounded-2xl border">
        <table className="w-full min-w-[900px] text-left text-sm">
          <thead><tr>{["Module", "Name", "Status", "Tracker", "Backend", "Database", "Integration", "Dependency"].map((h) => <th key={h} className="p-3">{h}</th>)}</tr></thead>
          <tbody>{items.map((i) => (
            <tr key={i.module} className="border-t"><td className="p-3">{i.module}</td><td className="p-3 font-semibold">{i.name}</td>
            <td className="p-3">{i.status}</td><td className="p-3">{i.tracker}</td><td className="p-3">{i.backend}</td>
            <td className="p-3">{i.database}</td><td className="p-3">{i.integration}</td><td className="p-3">{i.dependency}</td></tr>
          ))}</tbody>
        </table>
      </div>
      {items.length === 0 && <p className="mt-4 rounded-xl border p-4">No modules match this filter. Clear the search to see all modules.</p>}
    </main>
  );
}
