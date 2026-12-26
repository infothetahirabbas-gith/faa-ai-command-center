"use client";
import { useEffect, useState } from "react";
import { KpiCard } from "@/components/ui";
import { computeKpiValue, KPI_NOTE } from "@/lib/kpi-cards";
import { RECORDS_KEY, loadJson, migrateDrafts, type LocalRecord } from "@/lib/local";

export default function ModuleKpis({ slug, kpis }: { slug: string; kpis: string[] }) {
  const [records, setRecords] = useState<LocalRecord[]>([]);
  useEffect(() => { setRecords(migrateDrafts(loadJson<LocalRecord[]>(RECORDS_KEY, []))); }, []);
  const action = slug === "whatsapp"
    ? { href: "/whatsapp/?open=connect#connect-whatsapp", cta: "Connect WhatsApp ya Add record" }
    : slug === "communication"
      ? { href: "/communication/?open=email#inbox-agent", cta: "Connect Email ya Add record" }
      : { href: `/${slug}/?open=create#workspace`, cta: "Add record / import karein" };
  const mine = records.filter((r) => !r.deletedAt && r.module === slug);
  const statuses = [...new Set(mine.map((r) => r.status))].slice(0, 6);
  const max = Math.max(1, ...statuses.map((st) => mine.filter((r) => r.status === st).length));
  return (<>
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {kpis.map((k) => (
        <KpiCard key={k} label={k} value={computeKpiValue(k, records, slug)} note={KPI_NOTE}
          href={`/${slug}/?open=records#workspace`} cta={action.cta} actionHref={action.href} />
      ))}
    </div>
    <div className="kpi-chart surface mt-4 rounded-2xl p-5" aria-label="Entered data chart">
      <p className="font-extrabold">📊 Entered data chart, {slug} ({mine.length} records)</p>
      {mine.length === 0 ? (<>
        <p className="muted mt-2 text-sm">Abhi chart khaali hai kyun ke records 0 hain. Record add ya import karein, chart khud ban jayega. Fake chart nahi dikhaya jata.</p>
        <a href={action.href} className="mt-3 inline-block rounded-full bg-[#981b2b] px-5 py-2.5 text-sm font-bold text-white">+ Add data karein</a>
      </>) : statuses.map((st) => {
        const n = mine.filter((r) => r.status === st).length;
        return (<div key={st} className="mt-3">
          <div className="flex justify-between text-sm font-semibold"><span>{st}</span><span>{n}</span></div>
          <div className="mt-1 h-4 overflow-hidden rounded-full bg-black/10"><div className="chart-bar h-full rounded-full" style={{ width: `${(n / max) * 100}%` }} /></div>
        </div>);
      })}
    </div>
  </>);
}
