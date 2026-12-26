
"use client";
import {useEffect,useMemo,useState} from "react";
import {RECORDS_KEY,loadJson,type LocalRecord} from "@/lib/local";
import * as E from "@/lib/enterprise";
export default function EnterprisePanel({kind="enterprise"}:{kind?:string}){
 const [records,setRecords]=useState<LocalRecord[]>([]);const [msg,setMsg]=useState("");
 useEffect(()=>{setRecords(loadJson<LocalRecord[]>(RECORDS_KEY,[]));},[]);
 const brief=useMemo(()=>E.ceoBriefing(records),[records]);const fin=useMemo(()=>E.financeSummary(records),[records]);
 const twin=E.digitalTwin(records);const findings=E.biFindings(records);const issues=E.dataQuality(records);
 const cards:[string,string][]=[
  ["CEO Daily Briefing",`Records ${brief.records}, leads ${brief.leads}, unanswered WhatsApp ${brief.unansweredWhatsapp}, confirmed bookings ${brief.confirmedBookings}, overdue ${brief.overdue}`],
  ["Company Digital Twin",`Modules ${twin.modules}, records ${twin.records}, branches ${twin.branches.join(", ")||"0 configured in entered data"}. Freshness: ${twin.freshness}`],
  ["Finance Ledger",`Revenue PKR ${fin.revenue}, collected PKR ${fin.collected}, receivables PKR ${fin.receivables}, gross profit PKR ${fin.grossProfit}, net profit PKR ${fin.netProfit}`],
  ["AI Business Intelligence",findings.length?findings.map(f=>f.type+": "+f.evidence).join(" | "):"0 findings from entered records. Add ya import karein, phir evidence ke sath findings aayengi."],
  ["Data Quality Center",`${issues.length} issues. ${issues.slice(0,3).map(i=>i.type).join(", ")||"Clean entered data"}`],
  ["Predictive BI",`Forecast estimate ${E.forecast(records.map(r=>r.value??0)).estimate}. ${E.forecast([0,0]).assumptions}`],
  ["AI CEO Autopilot","Permission-aware approved workflows, idempotent execution, audit har action par. Sensitive action approval ke baghair nahi."],
  ["Customer Self-Service Portal",E.CUSTOMER_PORTAL.join(", ")+". Sirf apne records, identity verification ke baad."],
  ["Emergency Travel Operations","Critical, High, Normal, Low severity, assignment, escalation, CEO critical overview."],
  ["Legal and Compliance Center",E.COMPLIANCE.join(", ")],
  ["Mobile Employee Workspace","Mobile-first PWA ready shell, offline entered records controlled sync jab database connect ho."],
  ["Notification Intelligence",`${E.NOTIFICATION_INTELLIGENCE.channels.join(", ")}. Quiet hours, dedupe, retry, escalation.`],
  ["Release and Rollback",`${E.RELEASE.environments.join(", ")}. ${E.RELEASE.rollback}`],
  ["Data Lifecycle",E.DATA_LIFECYCLE.join(", ")],
  ["E2E QA Center",E.E2E_JOURNEYS.join(", ")],
  ["API Developer Platform",`${E.API_PLATFORM.version}, API keys, OAuth, signed webhooks, rate limits, logs, rotation.`],
  ["Enterprise AI Governance",`${E.AI_GOVERNANCE.providers.join(", ")}. Human review, prompt injection defence, fallback.`],
  ["Business Continuity",`${E.CONTINUITY.backups}. ${E.CONTINUITY.restore}.`],
  ["Knowledge Governance","SOP/policy versions, owners, review expiry, jawab source plus version ke sath."],
  ["Multi-Branch Command",Object.entries(E.branchCommand(records)).map(([k,v])=>`${k}: ${v.records} records`).join(", ")||"0 branch records entered. Branch add karein."],
  ["Scope Freeze",E.SCOPE_FREEZE],
 ];
 const shown=kind==="enterprise"?cards:cards.filter(c=>c[0].toLowerCase().includes(kind.toLowerCase())) .length?cards.filter(c=>c[0].toLowerCase().includes(kind.toLowerCase())):cards.slice(0,8);
 return <section className="surface rounded-3xl p-5">
  <p className="text-xs font-extrabold uppercase tracking-widest text-[#c9a227]">NEW v0.8 Enterprise Intelligence</p>
  <h2 className="mt-1 text-2xl font-extrabold">Enterprise Command, accurate data ke sath</h2>
  <p className="muted mt-2 text-sm">Source: entered/imported records ({records.length}). Database, auth aur integrations credentials ke baad live honge, status saaf Not connected hai, fake data kabhi nahi. Assistant Roman Urdu mein jawab dega.</p>
  <div className="mt-4 flex flex-wrap gap-2">
   <button className="rounded-full bg-[#981b2b] px-4 py-2 text-sm font-bold text-white" onClick={()=>setMsg(`Briefing tayyar hai: ${brief.records} records, ${brief.leads} leads, ${brief.confirmedBookings} confirmed bookings, net profit PKR ${fin.netProfit}.`)}>Aaj ki briefing chalao</button>
   <button className="surface rounded-full px-4 py-2 text-sm font-bold" onClick={()=>window.print()}>Print / PDF</button>
   <a className="surface rounded-full px-4 py-2 text-sm font-bold" href="/api/enterprise/">Enterprise API status</a>
   <a className="surface rounded-full px-4 py-2 text-sm font-bold" href="/assistant/">Voice Agent Urdu</a>
  </div>
  {msg?<p role="status" className="mt-3 rounded-xl bg-emerald-500/15 p-3 text-sm font-semibold">{msg}</p>:null}
  <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
   {shown.map(([t,d])=><article key={t} className="rounded-2xl border border-white/10 bg-gradient-to-br from-[#981b2b]/20 to-transparent p-4"><h3 className="font-extrabold">{t}</h3><p className="muted mt-2 text-sm">{d}</p></article>)}
  </div>
 </section>;
}
