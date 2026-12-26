"use client";
import { useEffect, useMemo, useState } from "react";
import type { LocalRecord } from "@/lib/local";

const PALETTE = ["#06b6d4", "#8b5cf6", "#14b8a6", "#c9a227", "#3b82f6", "#f59e0b"];

function Counter({ value, label }: { value: number; label: string }) {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setShown(value); return; }
    let frame = 0; const steps = 24;
    const timer = setInterval(() => { frame++; setShown(Math.round((value * frame) / steps)); if (frame >= steps) clearInterval(timer); }, 30);
    return () => clearInterval(timer);
  }, [value]);
  return <div className="rounded-2xl bg-gradient-to-br from-[#0b1f3a] via-[#0e7490] to-[#6d28d9] p-4 text-white shadow-lg">
    <p className="text-3xl font-extrabold" aria-label={`${label}: ${value}`}>{shown.toLocaleString()}</p>
    <p className="text-sm font-semibold opacity-90">{label}</p></div>;
}

export default function DashboardCharts({ records }: { records: LocalRecord[] }) {
  const data = useMemo(() => {
    const active = records.filter((r) => !r.deletedAt);
    const days = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(); d.setDate(d.getDate() - (6 - i));
      const key = d.toISOString().slice(0, 10);
      return { label: d.toLocaleDateString("en-GB", { weekday: "short" }),
        count: active.filter((r) => (r.createdAt || "").slice(0, 10) === key).length };
    });
    const byDept = new Map<string, number>(); const byStatus = new Map<string, number>();
    for (const r of active) {
      byDept.set(r.department || r.module || "General", (byDept.get(r.department || r.module || "General") || 0) + 1);
      byStatus.set(r.status || "New", (byStatus.get(r.status || "New") || 0) + 1);
    }
    return { active, days,
      depts: [...byDept.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6),
      statuses: [...byStatus.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6),
      value: active.reduce((s, r) => s + (r.value || 0), 0) };
  }, [records]);
  const maxDay = Math.max(1, ...data.days.map((d) => d.count));
  const points = data.days.map((d, i) => `${(i / 6) * 280 + 10},${90 - (d.count / maxDay) * 70}`).join(" ");
  const maxDept = Math.max(1, ...data.depts.map((d) => d[1]));
  const totalStatus = Math.max(1, data.statuses.reduce((s, x) => s + x[1], 0));
  let donutOffset = 25;
  return (
    <section aria-label="Performance graphs" className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div><h2 className="text-2xl font-extrabold">Performance at a Glance</h2>
        <p className="muted text-sm">Graphs are calculated only from records entered in this workspace. Zero means no records yet, never invented data.</p></div>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <Counter value={data.active.length} label="Total records" />
        <Counter value={data.depts.length} label="Active departments" />
        <Counter value={Math.round(data.value)} label="Recorded value" />
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <article className="surface rounded-3xl p-5">
          <h3 className="font-extrabold">Activity Trend, Last 7 Days</h3>
          <svg viewBox="0 0 300 110" className="mt-3 w-full" role="img" aria-label={`Trend values ${data.days.map((d) => `${d.label} ${d.count}`).join(", ")}`}>
            <defs><linearGradient id="trendFill" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#06b6d4" /><stop offset="55%" stopColor="#8b5cf6" /><stop offset="100%" stopColor="#c9a227" />
            </linearGradient></defs>
            <polyline points={points} fill="none" stroke="url(#trendFill)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
            {data.days.map((d, i) => <circle key={d.label + i} cx={(i / 6) * 280 + 10} cy={90 - (d.count / maxDay) * 70} r="4" fill={PALETTE[i % PALETTE.length]} />)}
          </svg>
          <div className="flex justify-between text-xs font-bold">{data.days.map((d, i) => <span key={i}>{d.label}<br />{d.count}</span>)}</div>
        </article>
        <article className="surface rounded-3xl p-5">
          <h3 className="font-extrabold">Department Performance</h3>
          {data.depts.length === 0 ? <p className="muted mt-4 text-sm">No department records yet. Add a record and this graph will update automatically.</p> :
            <div className="mt-4 space-y-3">{data.depts.map(([name, count], i) => (
              <div key={name}><div className="flex justify-between text-sm font-bold"><span>{name}</span><span>{count}</span></div>
              <div className="mt-1 h-3 overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
                <div className="h-full rounded-full transition-all duration-700 motion-reduce:transition-none"
                  style={{ width: `${(count / maxDept) * 100}%`, background: `linear-gradient(90deg, ${PALETTE[i % PALETTE.length]}, #c9a227)` }} />
              </div></div>))}</div>}
        </article>
        <article className="surface rounded-3xl p-5">
          <h3 className="font-extrabold">Work Status</h3>
          {data.statuses.length === 0 ? <p className="muted mt-4 text-sm">No status data yet. The donut will appear from real entered records.</p> :
            <div className="mt-3 flex items-center gap-4">
              <svg viewBox="0 0 42 42" className="h-32 w-32 shrink-0" role="img" aria-label={data.statuses.map(([s, c]) => `${s} ${c}`).join(", ")}>
                <circle cx="21" cy="21" r="15.9" fill="none" stroke="#e5e7eb" strokeWidth="5" />
                {data.statuses.map(([name, count], i) => {
                  const pct = (count / totalStatus) * 100; const offset = donutOffset; donutOffset -= pct;
                  return <circle key={name} cx="21" cy="21" r="15.9" fill="none" stroke={PALETTE[i % PALETTE.length]}
                    strokeWidth="5" strokeDasharray={`${pct} ${100 - pct}`} strokeDashoffset={offset} />;
                })}
                <text x="21" y="23" textAnchor="middle" fontSize="8" fontWeight="800" fill="currentColor">{data.active.length}</text>
              </svg>
              <ul className="space-y-1 text-sm font-semibold">{data.statuses.map(([name, count], i) => (
                <li key={name}><span aria-hidden="true" className="mr-2 inline-block h-3 w-3 rounded-full" style={{ background: PALETTE[i % PALETTE.length] }} />{name}: {count}</li>))}
              </ul>
            </div>}
          <svg viewBox="0 0 300 40" className="mt-4 w-full" role="img" aria-label="Sparkline of daily activity">
            <polyline points={data.days.map((d, i) => `${(i / 6) * 280 + 10},${34 - (d.count / maxDay) * 26}`).join(" ")}
              fill="none" stroke="#14b8a6" strokeWidth="3" strokeLinecap="round" />
          </svg>
        </article>
      </div>
    </section>
  );
}
