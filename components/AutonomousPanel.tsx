"use client";
import { useEffect, useMemo, useState } from "react";
import { RECORDS_KEY, loadJson, saveJson, type LocalRecord } from "@/lib/local";
import * as A from "@/lib/autonomous";

const AGENT_KEY="faa-agents-v3", RUN_KEY="faa-agent-runs-v3", IP_KEY="faa-ip-rules-v3", OUT_KEY="faa-rec-outcomes-v3", DEPT_KEY="faa-custom-depts-v3", CAT_KEY="faa-wa-cats-v3";
function Card({title,children}:{title:string;children:React.ReactNode}){return <section className="surface rounded-2xl p-5"><h2 className="text-xl font-extrabold">{title}</h2><div className="mt-3 space-y-3 text-sm">{children}</div></section>;}
function Badge({children}:{children:React.ReactNode}){return <span className="rounded-full bg-[#171a21] px-3 py-1 text-xs font-extrabold text-white">{children}</span>;}

export default function AutonomousPanel({kind="agents"}:{kind?:string}){
 const [records,setRecords]=useState<LocalRecord[]>([]);
 const [enabled,setEnabled]=useState<Record<string,boolean>>({});
 const [runs,setRuns]=useState<A.AgentRun[]>([]);
 const [rules,setRules]=useState<A.IpRule[]>([]);
 const [ip,setIp]=useState("");const [msg,setMsg]=useState("");
 const [checks,setChecks]=useState<A.ServiceCheck[]>([]);
 const [sites,setSites]=useState<{url:string;status:number|null;ms:number|null;state:string;suggestion:string}[]>([]);
 const [outcomes,setOutcomes]=useState<Record<string,string>>({});
 const [customDepts,setCustomDepts]=useState<string[]>([]);const [deptName,setDeptName]=useState("");
 const [customCats,setCustomCats]=useState<string[]>([]);const [catName,setCatName]=useState("");
 const [sample,setSample]=useState("Assalam o Alaikum, Umrah package price bata dein");
 const [review,setReview]=useState("");const [rating,setRating]=useState(5);
 useEffect(()=>{setRecords(loadJson(RECORDS_KEY,[]));setEnabled(loadJson(AGENT_KEY,{}));setRuns(loadJson(RUN_KEY,[]));setRules(loadJson(IP_KEY,[]));setOutcomes(loadJson(OUT_KEY,{}));setCustomDepts(loadJson(DEPT_KEY,[]));setCustomCats(loadJson(CAT_KEY,[]));},[]);
 const recs=useMemo(()=>A.recommendations(records),[records]);
 const forecasts=useMemo(()=>[["Sales revenue",A.seriesFromRecords(records,"sales")],["Bookings",A.seriesFromRecords(records,"bookings")],["Leads",A.seriesFromRecords(records,"leads")],["Finance",A.seriesFromRecords(records,"finance")]].map(([l,s])=>A.forecastV3(s as number[],l as string)),[records]);
 function persistRuns(next:A.AgentRun[]){setRuns(next);saveJson(RUN_KEY,next);}
 async function runChecks(){
  const targets:[string,string][]=[["Frontend homepage","/"],["Health API","/api/health/"],["Enterprise API","/api/enterprise/"],["Agents API","/api/agents/"],["ML API","/api/ml/"]];
  const out:A.ServiceCheck[]=[];
  for(const [name,url] of targets){const t=performance.now();try{const r=await fetch(url);out.push({name,ok:r.ok,ms:Math.round(performance.now()-t),detail:`HTTP ${r.status}`});}catch{out.push({name,ok:false,ms:Math.round(performance.now()-t),detail:"Fetch failed"});}}
  out.push({name:"PostgreSQL database",ok:null,ms:null,detail:"Not connected, DATABASE_URL pending"});
  out.push({name:"Redis / queues",ok:null,ms:null,detail:"Not connected, REDIS_URL pending"});
  out.push({name:"WhatsApp / Email / Ads / Telephony",ok:null,ms:null,detail:"Not connected, credentials pending"});
  setChecks(out);
  const run:A.AgentRun={agentId:"health",at:new Date().toISOString(),ok:out.some(c=>c.ok),detail:`${out.filter(c=>c.ok).length} healthy, ${out.filter(c=>c.ok===false).length} degraded, ${out.filter(c=>c.ok===null).length} not connected`};
  persistRuns([...runs,run]);setMsg("System health real checks complete. Not connected services saaf labelled hain, fake healthy nahi.");
 }
 async function checkSites(){
  setMsg("Website Guardian real checks chala raha hai...");
  try{const r=await fetch("/api/website-check/");const j=await r.json();setSites(j.data?.sites??j.sites??[]);
   persistRuns([...runs,{agentId:"website",at:new Date().toISOString(),ok:r.ok,detail:"flyaviationtravel.com, faatravel.vercel.app aur apni routes check huin"}]);
   setMsg("Website checks complete. Broken link par guessed URL kabhi nahi lagega.");
  }catch{setMsg("Website check fail hua, dobara try karein.");}
 }
 function runAgent(id:string){const detail=id==="sales"?`${records.filter(r=>r.module==="leads").length} leads, ${records.filter(r=>r.module==="sales").length} sales records analyzed`
  :id==="communication"?`${records.filter(r=>r.module==="whatsapp"&&r.status==="Unanswered").length} unanswered WhatsApp entered records`
  :id==="database"?A.databaseGuardian(records,false).integrity
  :id==="security"?`${rules.length} IP rules, login log model active`
  :`${records.length} entered records analyzed, source entered/imported data`;
  persistRuns([...runs,{agentId:id,at:new Date().toISOString(),ok:true,detail}]);setMsg(`${id} agent run complete: ${detail}`);}
 const health=A.healthSummary(checks);
 return <div className="space-y-5">
  <section className="rounded-3xl border-2 border-[#0e7490] p-6">
   <div className="flex flex-wrap gap-2"><Badge>NEW v0.9 Autonomous AI</Badge><Badge>Module 27 ML</Badge><Badge>Roman Urdu accurate</Badge></div>
   <h1 className="mt-3 text-3xl font-extrabold">{kind==="ml"?"Executive Intelligence, ML aur AI Business Advisor":"AI Agents Command Center, Security, Health aur Self-Healing"}</h1>
   <p className="mt-2 font-semibold">Assalam o Alaikum Tahir, 10 AI agents, cybersecurity, system health, website guardian, departments, performance engine aur predictive intelligence aik jagah. Har number entered records ya real check se hai, prediction estimate hai, verified result nahi.</p>
   <div className="mt-4 flex flex-wrap gap-2">
    <button onClick={runChecks} className="min-h-[44px] rounded-full bg-[#0e7490] px-5 py-2 font-bold text-white">System health real check chalao</button>
    <button onClick={checkSites} className="surface min-h-[44px] rounded-full px-5 py-2 font-bold">Website links check karo</button>
    <a href="/executive-intelligence/" className="surface min-h-[44px] rounded-full px-5 py-2 font-bold">Executive Intelligence</a>
    <a href="/departments/" className="surface min-h-[44px] rounded-full px-5 py-2 font-bold">Departments A-J</a>
    <a href="/reviews/" className="surface min-h-[44px] rounded-full px-5 py-2 font-bold">Google Reviews</a>
   </div>
   {msg?<p role="status" className="mt-3 rounded-xl border border-dashed p-3 font-semibold">{msg}</p>:null}
  </section>

  <Card title="AI Agent Supervision Dashboard, 10 agents">
   <div className="grid gap-3 md:grid-cols-2">
   {A.AGENTS.map(agent=>{const on=enabled[agent.id]!==false;const s=A.agentStats(runs,agent.id,on);return <article key={agent.id} className="surface rounded-xl p-4">
    <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-extrabold">{agent.name}</h3><Badge>{s.status}</Badge></div>
    <p className="muted mt-1">{agent.responsibility}</p>
    <p className="mt-2 text-xs font-semibold">Permissions: {agent.permissions.join(", ")}</p>
    <p className="mt-2 text-xs">Runs {s.runs}, success {s.successRate??"no run yet"}{s.successRate!==null?"%":""}, failure {s.failureRate??"no run yet"}{s.failureRate!==null?"%":""}, heartbeat {s.lastHeartbeat??"none"}, last success {s.lastSuccess??"none"}</p>
    <p className="text-xs">Current task: {s.currentTask}. Supervisor: {A.supervisorAction(s)}</p>
    {s.activity[0]?<p className="mt-1 text-xs">Last activity: {s.activity[0].detail}</p>:null}
    <div className="mt-3 flex flex-wrap gap-2">
     <button onClick={()=>runAgent(agent.id)} disabled={!on} className="min-h-[44px] rounded-full bg-[#0e7490] px-4 py-2 font-bold text-white disabled:opacity-40">Run now</button>
     <button onClick={()=>{const next={...enabled,[agent.id]:!on};setEnabled(next);saveJson(AGENT_KEY,next);}} className="surface min-h-[44px] rounded-full px-4 py-2 font-bold">{on?"Stop / Disable":"Start / Enable"}</button>
    </div></article>;})}
   </div>
  </Card>

  <div className="grid gap-5 lg:grid-cols-2">
  <Card title="Cybersecurity Guardian, IP protection">
   <p>Rate limiting, progressive throttling, temporary block, allowlist, manual unblock, severity aur history. Single failed attempt par permanent block kabhi nahi, admin lockout protection on hai.</p>
   <label className="block font-semibold">IP address<input value={ip} onChange={e=>setIp(e.target.value)} placeholder="203.0.113.10" className="surface mt-1 w-full rounded-xl px-3 py-2.5"/></label>
   <div className="flex flex-wrap gap-2">
    <button className="min-h-[44px] rounded-full bg-[#0e7490] px-4 py-2 font-bold text-white" onClick={()=>{if(!ip.trim())return setMsg("IP likhein pehle.");const next=[...rules.filter(r=>r.ip!==ip),{ip,kind:"block" as const,permanent:false,reason:"Temporary block by administrator",expiresAt:new Date(Date.now()+30*60000).toISOString()}];setRules(next);saveJson(IP_KEY,next);setMsg(`${ip} temporary block 30 minute, audit history mein record.`);}}>Temporary block</button>
    <button className="surface min-h-[44px] rounded-full px-4 py-2 font-bold" onClick={()=>{if(!ip.trim())return;const next=[...rules.filter(r=>r.ip!==ip),{ip,kind:"allow" as const,permanent:false,reason:"Allowlisted by administrator"}];setRules(next);saveJson(IP_KEY,next);setMsg(`${ip} allowlist mein add.`);}}>Allowlist</button>
    <button className="surface min-h-[44px] rounded-full px-4 py-2 font-bold" onClick={()=>{const r=A.unblock(rules,ip,"Super Admin");setRules(r.rules);saveJson(IP_KEY,r.rules);setMsg(`${ip} unblock ho gaya, audit entry bani.`);}}>Manual unblock</button>
    <button className="surface min-h-[44px] rounded-full px-4 py-2 font-bold" onClick={()=>setMsg(A.permanentBlockAllowed(1,"",false).reason)}>Permanent block rule check</button>
   </div>
   <ul className="space-y-1">{rules.length?rules.map((r,i)=><li key={i}>{r.ip}: {r.kind}{r.permanent?" permanent":" temporary"}, {r.reason}{r.expiresAt?`, expires ${r.expiresAt}`:""}</li>):<li>Abhi koi IP rule nahi. Login attempts production auth connect hone par asal log mein aayenge.</li>}</ul>
  </Card>

  <Card title="System Health, Self-Healing, Website aur Database Guardian">
   <p>Health: healthy {health.healthy}, degraded {health.degraded}, not connected {health.notConnected}. Real check button upar hai.</p>
   <ul className="space-y-1">{checks.map(c=><li key={c.name}>{c.name}: {c.ok===null?"Not connected":c.ok?"Healthy":"Degraded/Failed"}, {c.detail}{c.ms!==null?`, ${c.ms} ms`:""}</li>)}</ul>
   <p><strong>Safe repairs:</strong> {A.SAFE_REPAIRS.join(", ")}.</p>
   <p>{A.healingPlan("Retry temporary failed API request").steps.join(" → ")}. {A.healingPlan("Retry").guardrails}</p>
   <ul className="space-y-1">{sites.map(s=><li key={s.url}>{s.url}: {s.state}, HTTP {s.status??"fail"}, {s.ms??"-"} ms. {s.suggestion}</li>)}</ul>
   <p>Database Guardian: {JSON.stringify(A.databaseGuardian(records,false))}</p>
  </Card>
  </div>

  <div className="grid gap-5 lg:grid-cols-2">
  <Card title="WhatsApp classification, attribution, routing, follow-up">
   <p>14 categories: {[...A.WHATSAPP_CATEGORIES,...customCats].join(", ")}</p>
   <label className="block font-semibold">Message test karein<textarea value={sample} onChange={e=>setSample(e.target.value)} className="surface mt-1 w-full rounded-xl px-3 py-2.5"/></label>
   <p>Category: <strong>{A.classifyWhatsApp(sample,customCats)}</strong>. Attribution: {A.attribution().source}. Routing: {A.whatsappRouting(A.classifyWhatsApp(sample,customCats),[]).department}, steps {A.whatsappRouting("Visa Enquiry",[]).steps.join(" → ")}.</p>
   <p>Follow-up schedule: {A.FOLLOWUP_SCHEDULE.map(f=>`${f.step} ${f.afterHours}h`).join(", ")}. Stop rules: response, conversion, opt-out, closed. {A.followupAllowed({responded:false,converted:false,optedOut:false,closed:false,templateApproved:true,windowOpen:false}).reason}</p>
   <div className="flex flex-wrap gap-2"><input value={catName} onChange={e=>setCatName(e.target.value)} placeholder="Custom category" className="surface rounded-xl px-3 py-2.5"/>
   <button className="min-h-[44px] rounded-full bg-[#0e7490] px-4 py-2 font-bold text-white" onClick={()=>{if(catName.trim().length<3)return;const n=[...customCats,catName.trim()];setCustomCats(n);saveJson(CAT_KEY,n);setCatName("");}}>Add category</button></div>
   <p>Email classification: {A.classifyEmail(sample).category}, priority {A.classifyEmail(sample).priority}. Templates approval ke baad, important emails pehle.</p>
  </Card>

  <Card title="Google Business Profile reviews, calling, departments">
   <label className="block font-semibold">Review rating 1-5<input type="number" min={1} max={5} value={rating} onChange={e=>setRating(Number(e.target.value))} className="surface mt-1 w-full rounded-xl px-3 py-2.5"/></label>
   <label className="block font-semibold">Review text<textarea value={review} onChange={e=>setReview(e.target.value)} className="surface mt-1 w-full rounded-xl px-3 py-2.5"/></label>
   <p>Sentiment {A.reviewAnalysis(rating,review).sentiment}, escalation {A.reviewAnalysis(rating,review).escalate?"yes":"no"}. Draft: {A.reviewAnalysis(rating,review).draft} {A.reviewAnalysis(rating,review).policy}</p>
   <p>Calling entered records: {JSON.stringify(A.callingStats(records))}</p>
   <div className="grid gap-2 sm:grid-cols-2">{[...A.DEPARTMENTS.map(d=>d.name),...customDepts].map(name=>{const s=A.departmentSummary(records,name);return <a key={name} href="/departments/" className="surface rounded-xl p-3 font-semibold">{name}: {s.records} records, {s.open} open, value {s.value}</a>;})}</div>
   <div className="flex flex-wrap gap-2"><input value={deptName} onChange={e=>setDeptName(e.target.value)} placeholder="Custom department, code change baghair" className="surface rounded-xl px-3 py-2.5"/>
   <button className="min-h-[44px] rounded-full bg-[#0e7490] px-4 py-2 font-bold text-white" onClick={()=>{if(deptName.trim().length<3)return;const n=[...customDepts,deptName.trim()];setCustomDepts(n);saveJson(DEPT_KEY,n);setDeptName("");}}>Add department</button></div>
  </Card>
  </div>

  <Card title="Universal Performance, Follow-up automation, Jarvis, Notifications, Audit">
   <p>Department KPIs: {A.DEPARTMENTS.map(d=>`${d.name} (${d.kpis.join(", ")})`).join("; ")}</p>
   <p>Score example entered target se: {JSON.stringify(A.performanceScore({actual:records.length,target:Math.max(1,records.length),quality:80,compliance:100}))} Daily, weekly, monthly scorecards targets aur weights configurable.</p>
   <ul>{A.followupDetections(records).length?A.followupDetections(records).map(d=><li key={d.type}>{d.type}: {d.count}, {d.action}</li>):<li>Abhi entered records mein follow-up detection issue nahi. Visual automation builder Automation module mein hai.</li>}</ul>
   <p>Jarvis command categories: information, report, draft, internal task, external communication, sensitive, security. Example security scan: {A.jarvisCategory("Website ka security scan karo").category}, confirmation {String(A.jarvisCategory("Website ka security scan karo").confirmation)}. Evidence: {JSON.stringify(A.evidence("Today","Entered records",records.length,["WhatsApp sync","Email sync","Database"]))}</p>
   <p>Notifications: {A.NOTIFICATION_CHANNELS.join(", ")}. Critical security notification quiet hours se hide nahi hogi: {String(A.notificationAllowed({criticalSecurity:true,quietHours:true},true))}</p>
   <p>Audit format: actor, action, time, record, previous, new, IP, outcome, correlation ID. Example correlation {A.auditEntry("CEO","Agent run","ai-agents").correlationId}</p>
  </Card>

  <Card title="Module 27, Predictive Intelligence aur Executive Dashboard">
   <div className="grid gap-3 md:grid-cols-2">{forecasts.map(f=><article key={f.label} className="surface rounded-xl p-4"><h3 className="font-extrabold">{f.label} forecast</h3>
    <p>{f.status}. Estimate {f.estimate??"insufficient data"}, interval {f.low??"-"} to {f.high??"-"}, points {f.points}.</p><p className="muted">{f.assumptions}. Accuracy: {f.accuracy}</p></article>)}</div>
   <p>Lead conversion prediction prioritisation ke liye, auto-reject kabhi nahi. Anomaly: {JSON.stringify(A.anomalyV3(A.seriesFromRecords(records,"sales")))}</p>
   <p>Actual vs predicted aur model health: {A.MODEL_REGISTRY.map(m=>`${m.model} v${m.version}, ${m.status}`).join("; ")}</p>
   <p>Filters: date, department, employee, campaign, service, branch module workspaces aur reports mein available hain.</p>
  </Card>

  <Card title="Recommendation Engine, Opportunity Discovery, AI Business Advisor">
   {recs.map(r=><article key={r.title} className="surface rounded-xl p-4"><h3 className="font-extrabold">{r.title}</h3>
    <p>Problem: {r.problem}</p><p>Supporting data: {r.supportingData}. Why: {r.whyItMatters}. Impact: {r.expectedImpact}. Confidence: {r.confidence}.</p>
    <p>Actions: {r.suggestedActions.join(", ")}. Department {r.department}, role {r.suggestedRole}, priority {r.priority}, approval {r.approval}.</p>
    <p>Outcome: {outcomes[r.title]??"pending"}. {r.outcomeTracking}</p>
    <div className="mt-2 flex flex-wrap gap-2">{["Accepted","Rejected","Modified","Completed","Unsuccessful"].map(o=><button key={o} onClick={()=>{const n={...outcomes,[r.title]:o};setOutcomes(n);saveJson(OUT_KEY,n);}} className="surface min-h-[44px] rounded-full px-4 py-2 font-bold">{o}</button>)}</div>
   </article>)}
   <p>Opportunities: {A.opportunities(records).length?A.opportunities(records).map(o=>`${o.opportunity} (${o.evidence}, ${o.priority})`).join("; "):"Entered service records aane par opportunity discovery evidence ke sath dikhegi."}</p>
   <p>Advisor sawal: {A.ADVISOR_QUESTIONS.join(" ")}</p>
   <a href="/assistant/" className="inline-block min-h-[44px] rounded-full bg-[#0e7490] px-5 py-2 font-bold text-white">Jarvis se Urdu mein poochein</a>
  </Card>

  <div className="grid gap-5 lg:grid-cols-2">
  <Card title="ML lifecycle, governance, decision levels, reporting">
   <p>{A.ML_LIFECYCLE.join(" → ")}</p>
   <p>Decision levels: {A.DECISION_LEVELS.map(d=>`Level ${d.level}: ${d.rule}`).join("; ")}</p>
   <p>Reporting: {A.REPORT_SCHEDULE.map(r=>`${r.cadence}: ${r.items.join(", ")}`).join("; ")}. Delivery authorised WhatsApp/email approval se.</p>
   <p>Python service ai-service FastAPI scaffold repo mein hai, Vercel par deployed claim nahi. Deep learning pretrained model tab jab real data aur provider ready ho, simple model behtar ho to wahi use hoga.</p>
  </Card>
  <Card title="Integration settings, 11 integrations honest status">
   <ul className="space-y-2">{A.INTEGRATIONS_11.map(name=>{const s=A.integrationStatus(name,false);return <li key={name}><strong>{name}</strong>: {s.status}, auth {s.auth}, last sync none, webhook {s.webhook}, permissions {s.permissions}. <a className="font-bold text-[#0e7490]" href="/settings/?open=access#workspace">Connect settings</a></li>;})}</ul>
  </Card>
  </div>
 </div>;
}
