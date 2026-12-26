"use client";
import {useEffect,useMemo,useState} from "react";
import * as M from "@/lib/modules120";
export default function Modules120Panel(){
 const [state,setState]=useState<M.MState>(M.emptyM());
 const [q,setQ]=useState("");const [mod,setMod]=useState(93);const [title,setTitle]=useState("");const [owner,setOwner]=useState("");const [dept,setDept]=useState("Operations");const [value,setValue]=useState("0");const [due,setDue]=useState("");const [evidence,setEvidence]=useState("");const [msg,setMsg]=useState("");const [reduced,setReduced]=useState(false);
 useEffect(()=>{try{const s=localStorage.getItem(M.M120_KEY);if(s)setState(JSON.parse(s));}catch{}},[]);
 const save=(s:M.MState)=>{setState(s);try{localStorage.setItem(M.M120_KEY,JSON.stringify(s));}catch{}};
 const items=state.items;const mat=useMemo(()=>M.maturity(items),[items]);const graph=useMemo(()=>M.knowledgeGraph(items),[items]);
 const results=q?M.enterpriseSearch(items,q):[];
 const renewals=M.renewalAlerts(items);
 const add=()=>{if(!title.trim()){setMsg("Title likhein.");return;}const dup=M.duplicateCheck(items,title,mod);const item:M.MItem={id:Date.now().toString(),module:mod,title:title.trim(),owner:owner||"Unassigned",department:dept,status:"Open",value:Number(value)||0,due,evidence,companyId:"faa-fly-aviation-travel",branch:"All branches",createdAt:new Date().toISOString()};save({...state,items:[item,...items],audit:[`${new Date().toISOString()} Module ${mod} record created: ${item.title}`,...state.audit]});setTitle("");setMsg(dup.length?`Record add ho gaya, duplicate warning: ${dup.length} same title pehle se hai.`:`Module ${mod} record add ho gaya, CEO dashboard aur search mein aa gaya.`);};
 const act=(id:string,status:string)=>{save({...state,items:items.map(i=>i.id===id?{...i,status}:i),audit:[`${new Date().toISOString()} ${id} status ${status}`,...state.audit]});setMsg(`Status ${status} ho gaya, audit log mein record hai.`);};
 const exportCsv=()=>{const csv=["module,title,owner,department,status,value,due,evidence,companyId,createdAt",...items.map(i=>[i.module,JSON.stringify(i.title),i.owner,i.department,i.status,i.value,i.due,i.evidence,i.companyId,i.createdAt].join(","))].join("\n");const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([csv],{type:"text/csv"}));a.download="faa-modules-26-120.csv";a.click();};
 return <section className="surface rounded-3xl p-5" aria-label="Modules 26 to 120">
  <p className="text-xs font-extrabold uppercase tracking-widest text-[#c9a227]">NEW v1.2 Modules 26-120 Enterprise Intelligence</p>
  <h2 className="mt-1 text-2xl font-extrabold">Modules 26-120, all in one working system</h2>
  <p className="muted mt-2 text-sm">Source: entered records ({items.length}). Company: Fly Aviation Travel, companyId isolation ready, BeingEcom future mein separate company. Database aur integrations credentials ke baad live, fake data kabhi nahi. Assistant Roman Urdu mein jawab dega.</p>
  <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
   {[["Entered records",String(items.length)],["Overdue",String(items.filter(i=>M.isOverdue(i)).length)],["Renewal alerts 30 din",String(renewals.length)],["Maturity evidence score",`${mat.score}/100 ${mat.level}`]].map(([t,v])=><article key={t} className="rounded-2xl border border-white/10 p-4"><p className="muted text-xs font-bold uppercase">{t}</p><p className="mt-1 text-2xl font-extrabold">{v}</p></article>)}
  </div>
  <div className="mt-5 rounded-2xl border border-[#981b2b]/40 p-4">
   <h3 className="font-extrabold">Record add karein, kisi bhi module mein</h3>
   <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
    <label className="text-sm font-bold">Module<select aria-label="Module" className="mt-1 w-full rounded-xl border p-2" value={mod} onChange={e=>setMod(Number(e.target.value))}>{M.CATALOG.map(([n,t])=><option key={n} value={n}>{n}. {t}</option>)}</select></label>
    <label className="text-sm font-bold">Title<input aria-label="Title" className="mt-1 w-full rounded-xl border p-2" value={title} onChange={e=>setTitle(e.target.value)} placeholder="Maslan Sales risk, asset laptop, contract renewal"/></label>
    <label className="text-sm font-bold">Owner / Employee<input aria-label="Owner" className="mt-1 w-full rounded-xl border p-2" value={owner} onChange={e=>setOwner(e.target.value)}/></label>
    <label className="text-sm font-bold">Department<input aria-label="Department" className="mt-1 w-full rounded-xl border p-2" value={dept} onChange={e=>setDept(e.target.value)}/></label>
    <label className="text-sm font-bold">Value PKR<input aria-label="Value" type="number" className="mt-1 w-full rounded-xl border p-2" value={value} onChange={e=>setValue(e.target.value)}/></label>
    <label className="text-sm font-bold">Due / Renewal date<input aria-label="Due date" type="date" className="mt-1 w-full rounded-xl border p-2" value={due} onChange={e=>setDue(e.target.value)}/></label>
    <label className="text-sm font-bold">Evidence reference<input aria-label="Evidence" className="mt-1 w-full rounded-xl border p-2" value={evidence} onChange={e=>setEvidence(e.target.value)} placeholder="Record ID, document, approval"/></label>
    <button className="self-end rounded-full bg-[#981b2b] px-4 py-2.5 text-sm font-bold text-white" onClick={add}>Add record</button>
   </div>
   {msg?<p role="status" className="mt-3 rounded-xl bg-emerald-500/15 p-3 text-sm font-semibold">{msg}</p>:null}
  </div>
  <div className="mt-4 flex flex-wrap gap-2">
   <input aria-label="Enterprise search" className="min-w-64 flex-1 rounded-full border px-4 py-2 text-sm" placeholder="Enterprise search: unresolved sales, risk, contract, asset..." value={q} onChange={e=>setQ(e.target.value)}/>
   <button className="surface rounded-full px-4 py-2 text-sm font-bold" onClick={exportCsv}>Export Excel CSV</button>
   <button className="surface rounded-full px-4 py-2 text-sm font-bold" onClick={()=>window.print()}>Print / PDF report</button>
   <button className="surface rounded-full px-4 py-2 text-sm font-bold" aria-pressed={reduced} onClick={()=>{setReduced(!reduced);document.documentElement.style.setProperty("--motion",reduced?"1":"0");setMsg(reduced?"Animations on.":"Reduced motion on, accessibility ke liye.");}}>Reduced motion</button>
   <a className="surface rounded-full px-4 py-2 text-sm font-bold" href="/assistant/">Voice Agent Urdu</a>
   <a className="surface rounded-full px-4 py-2 text-sm font-bold" href="/settings/">Settings last</a>
  </div>
  {q?<div className="mt-3 rounded-2xl border p-4"><h3 className="font-extrabold">Search results {results.length}</h3>{results.length?results.map(r=><p key={r.id} className="mt-1 text-sm">{r.title}, Module {r.module}, {r.department}, source: {r.source}, {r.date.slice(0,10)}</p>):<p className="muted mt-1 text-sm">0 results entered records mein. Record add karein ya search badlein.</p>}</div>:null}
  <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
   {M.CATALOG.map(([n,t,d])=>{const rows=M.byModule(items,n);return <article key={n} className={`rounded-2xl border border-white/10 bg-gradient-to-br from-[#981b2b]/20 to-transparent p-4 ${reduced?"":"transition hover:-translate-y-0.5"}`}><p className="text-xs font-extrabold text-[#c9a227]">MODULE {n}</p><h3 className="font-extrabold">{t}</h3><p className="muted mt-2 text-sm">{d}</p><p className="mt-2 text-sm font-bold">Records {rows.length}, overdue {rows.filter(i=>M.isOverdue(i)).length}, value PKR {rows.reduce((a,i)=>a+i.value,0)}</p><button className="mt-2 rounded-full bg-[#981b2b] px-3 py-1.5 text-xs font-bold text-white" onClick={()=>{setMod(n);window.scrollTo({top:0,behavior:reduced?"auto":"smooth"});setMsg(`Module ${n} ${t} select ho gaya, upar record add karein.`);}}>Is module mein add karein</button></article>;})}
  </div>
  <div className="mt-5 grid gap-3 lg:grid-cols-2">
   <article className="rounded-2xl border p-4"><h3 className="font-extrabold">Knowledge Graph</h3><p className="muted mt-2 text-sm">Nodes {graph.nodes.length}, relationships {graph.edges.length}. {graph.edges.slice(0,5).map(e=>`${e.from} ${e.relation} ${e.to}`).join(" | ")||"Record add karein, relationships khud banengi."}</p></article>
   <article className="rounded-2xl border p-4"><h3 className="font-extrabold">Maturity aur Business Health</h3><p className="muted mt-2 text-sm">{mat.methodology} {mat.limitations}</p></article>
   <article className="rounded-2xl border p-4"><h3 className="font-extrabold">Multi-Company Architecture</h3><p className="muted mt-2 text-sm">{M.MULTI_COMPANY.primary}. {M.MULTI_COMPANY.model}. {M.MULTI_COMPANY.beingEcom}. {M.MULTI_COMPANY.decision}.</p></article>
   <article className="rounded-2xl border p-4"><h3 className="font-extrabold">Privacy aur Governance Guards</h3><ul className="muted mt-2 list-disc pl-5 text-sm">{M.PRIVACY_GUARDS.map(g=><li key={g}>{g}</li>)}</ul></article>
  </div>
  <div className="mt-5 rounded-2xl border p-4"><h3 className="font-extrabold">Recent records, approval aur audit</h3>
   {items.length?items.slice(0,20).map(i=><div key={i.id} className="mt-2 flex flex-wrap items-center gap-2 text-sm"><span className="font-bold">M{i.module} {i.title}</span><span>{i.owner}, {i.department}, {i.status}, PKR {i.value}</span><button className="rounded-full border px-2 py-1 text-xs font-bold" onClick={()=>act(i.id,"Approved")}>Approve</button><button className="rounded-full border px-2 py-1 text-xs font-bold" onClick={()=>act(i.id,"Completed")}>Complete</button><button className="rounded-full border px-2 py-1 text-xs font-bold" onClick={()=>act(i.id,"Manager Review")}>Manager review</button></div>):<p className="muted mt-2 text-sm">0 records. Upar se pehla record add karein, phir dashboard, graph, search aur reports mein aayega.</p>}
   <p className="muted mt-3 text-xs">Audit: {state.audit.slice(0,3).join(" | ")||"Abhi koi action nahi."}</p>
  </div>
 </section>;
}
