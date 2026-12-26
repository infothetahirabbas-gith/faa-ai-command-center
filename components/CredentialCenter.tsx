
"use client";
import { useEffect, useState } from "react";
type Slot = { id:string; name:string; purpose:string; envVars:string[]; anyOf?:string[]; ownerProvides:string; validation:string; points:number; status:string; missing:string[] };
export default function CredentialCenter() {
  const [slots,setSlots]=useState<Slot[]>([]); const [score,setScore]=useState<{current:number;remaining:number}|null>(null);
  const [msg,setMsg]=useState("Checking secure connections..."); const [busy,setBusy]=useState("");
  async function load(){ try{ const r=await fetch("/api/credentials/"); const d=await r.json(); setSlots(d.slots||[]); setScore(d.score||null);
    setMsg(`Checked ${new Date(d.checkedAt).toLocaleString()}. Connected 0 until a real validation test passes. Configured is not connected.`);}catch{setMsg("Connection check failed. No status was invented.");} }
  useEffect(()=>{load();},[]);
  async function test(id:string){ setBusy(id); try{ const r=await fetch("/api/credentials/",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({id})});
    const d=await r.json(); setMsg(d.message||d.error||"Test finished."); await load(); }catch{setMsg("Validation test failed to run. Nothing was marked connected.");} setBusy(""); }
  async function copyNames(s:Slot){ const names=[...s.envVars,...(s.anyOf||[])].join("\n"); try{await navigator.clipboard.writeText(names); setMsg(`Copied exact env names for ${s.name}. Paste names only in Vercel, values only in the secure env field.`);}catch{setMsg(names);} }
  return <section aria-label="Secure Credential Connection Center" className="mt-5 rounded-2xl border-2 border-[#0e7490] p-5">
    <h3 className="text-xl font-extrabold">Secure Credential Connection Center</h3>
    <p className="muted mt-1 text-sm">One place for every remaining connection. Set the exact env names in Vercel Project Settings, Environment Variables, then redeploy and press Test connection. Never paste a secret in chat, this page, GitHub or an export. {score?`Honest score ${score.current}/100, remaining ${score.remaining} points are blockers below.`:""}</p>
    <p className="mt-3 rounded-xl border border-dashed p-3 text-sm font-semibold" role="status" aria-live="polite">{msg}</p>
    <div className="mt-4 grid gap-3 md:grid-cols-2">
      {slots.map(s=><article key={s.id} className="surface rounded-2xl p-4">
        <div className="flex flex-wrap items-start justify-between gap-2"><h4 className="font-extrabold">{s.name}</h4>
        <span className="rounded-full bg-[#0e7490] px-3 py-1 text-xs font-extrabold text-white">{s.status==="configured_not_verified"?"Configured, not verified":"Not connected"}</span></div>
        <p className="muted mt-1 text-sm">{s.purpose}</p>
        <p className="mt-2 text-xs font-bold">Exact env names</p>
        <code className="mt-1 block overflow-x-auto rounded-xl bg-black/20 p-3 text-xs">{[...s.envVars,...(s.anyOf||[])].join("\n")||"None"}</code>
        {s.missing.length?<p className="mt-2 text-xs font-semibold">Missing: {s.missing.join(", ")}</p>:null}
        <p className="muted mt-2 text-xs">You provide: {s.ownerProvides}. Validation: {s.validation}. Score value: {s.points} point{s.points===1?"":"s"}.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" className="rounded-full bg-[#0e7490] px-4 py-2 text-sm font-bold text-white disabled:opacity-60" disabled={busy===s.id} onClick={()=>test(s.id)}>{busy===s.id?"Testing...":"Test connection"}</button>
          <button type="button" className="surface rounded-full px-4 py-2 text-sm font-bold" onClick={()=>copyNames(s)}>Copy env names</button>
        </div>
      </article>)}
    </div>
    <button type="button" className="surface mt-4 rounded-full px-4 py-2 text-sm font-bold" onClick={load}>Refresh connection status</button>
  </section>;
}
