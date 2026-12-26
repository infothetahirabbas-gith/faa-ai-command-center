// FAA v3.0 Autonomous + Module 27 ML logic. Pure, tested, entered records
// and real checks only. No fake connected, no invented numbers.
import type { LocalRecord } from "./local";
export const V3_VERSION="0.9.0";
export const AGENTS=[
 {id:"chief",name:"Chief AI Operations Agent",responsibility:"Business coordination, daily/weekly reports, bottlenecks, CEO alerts",permissions:["read all modules","create tasks","request approvals"]},
 {id:"security",name:"Cybersecurity Guardian Agent",responsibility:"Login threats, IP protection, suspicious activity, security reports",permissions:["read security logs","rate limit","temporary IP block","request permanent block approval"]},
 {id:"health",name:"System Health Monitoring Agent",responsibility:"Frontend, backend, APIs, database, queues, webhooks health",permissions:["run health checks","open incidents"]},
 {id:"healing",name:"Autonomous Self-Healing Agent",responsibility:"Safe retry, cache clear, queue recovery, verified repair, rollback",permissions:["approved safe procedures only","never change own permissions","never erase audit"]},
 {id:"website",name:"Website Monitoring Agent",responsibility:"Availability, links, 404/500, SSL, speed, forms, landing pages",permissions:["fetch public checks","suggest link fixes","auto only verified low-risk"]},
 {id:"database",name:"Database Guardian Agent",responsibility:"Integrity, duplicates, slow queries, backup verification",permissions:["read integrity","never auto-delete business records"]},
 {id:"sales",name:"AI Sales Intelligence Agent",responsibility:"Pipeline, qualification, assignment, follow-ups, forecasting",permissions:["read sales/leads","create follow-up tasks"]},
 {id:"marketing",name:"AI Marketing Intelligence Agent",responsibility:"Campaigns, CPL, ROAS, attribution, optimisation advice",permissions:["read marketing","never raise budget without approval"]},
 {id:"communication",name:"AI Communication Agent",responsibility:"WhatsApp, email, website enquiries, follow-ups, review requests",permissions:["draft messages","send only approved workflow"]},
 {id:"hr",name:"AI HR and Employee Intelligence Agent",responsibility:"Attendance, tasks, productivity, workload, performance trends",permissions:["read authorised HR records","never employment decision alone"]},
] as const;
export type AgentRun={agentId:string;at:string;ok:boolean;detail:string;durationMs?:number};
export function agentStats(runs:AgentRun[],agentId:string,enabled=true){
 const mine=runs.filter(r=>r.agentId===agentId);const ok=mine.filter(r=>r.ok).length;
 return{enabled,status:!enabled?"Disabled":mine.length?(mine[mine.length-1].ok?"Healthy":"Degraded"):"Ready, no run yet",
  runs:mine.length,successRate:mine.length?Math.round(ok/mine.length*100):null,failureRate:mine.length?Math.round((mine.length-ok)/mine.length*100):null,
  lastHeartbeat:mine[mine.length-1]?.at??null,lastSuccess:[...mine].reverse().find(r=>r.ok)?.at??null,
  currentTask:enabled?"Monitoring entered records and real checks":"Stopped by administrator",
  errors:mine.filter(r=>!r.ok).slice(-5),activity:mine.slice(-10).reverse()};
}
export function supervisorAction(stats:{status:string;enabled:boolean}){return stats.enabled&&stats.status==="Degraded"?"Restart eligible worker once, verify heartbeat, log audit":"No restart needed";}
// Security Guardian
export type LoginAttempt={ip:string;user:string;ok:boolean;at:string;admin?:boolean};
export type IpRule={ip:string;kind:"allow"|"block";permanent:boolean;reason:string;expiresAt?:string;approvedBy?:string};
export function securityDecision(attempts:LoginAttempt[],rules:IpRule[],ip:string,now=Date.now()){
 if(rules.some(r=>r.ip===ip&&r.kind==="allow"))return{action:"allow",reason:"Allowlisted IP",severity:"Low"};
 const active=rules.find(r=>r.ip===ip&&r.kind==="block"&&(r.permanent||!r.expiresAt||new Date(r.expiresAt).getTime()>now));
 if(active)return{action:"block",reason:active.reason,severity:active.permanent?"High":"Medium"};
 const recent=attempts.filter(a=>a.ip===ip&&!a.ok&&now-new Date(a.at).getTime()<15*60000);
 if(recent.length>=10)return{action:"temporary-block",minutes:30,reason:`${recent.length} failed attempts in 15 minutes`,severity:"High",permanent:false};
 if(recent.length>=5)return{action:"throttle",delaySeconds:60,reason:`${recent.length} failed attempts, progressive throttling`,severity:"Medium"};
 if(recent.length>=3)return{action:"rate-limit",delaySeconds:10,reason:`${recent.length} failed attempts`,severity:"Low"};
 return{action:"allow",reason:"Below risk threshold. Single failure never blocks.",severity:"Low"};
}
export function permanentBlockAllowed(failed:number,approvedBy:string,isAdminTarget:boolean){
 if(isAdminTarget)return{allowed:false,reason:"Administrator lockout protection: use break-glass approval, never auto permanent block."};
 if(failed<10)return{allowed:false,reason:"Permanent block needs repeated confirmed malicious activity, not a single attempt."};
 if(!approvedBy.trim())return{allowed:false,reason:"Authorised approval required for permanent block."};
 return{allowed:true,reason:"Approved permanent block may be recorded with evidence and audit."};
}
export function unblock(rules:IpRule[],ip:string,actor:string){return{rules:rules.filter(r=>!(r.ip===ip&&r.kind==="block")),audit:{actor,action:"IP unblocked",ip,at:new Date().toISOString()}};}
// Health + healing
export type ServiceCheck={name:string;ok:boolean|null;ms:number|null;detail:string};
export function healthSummary(checks:ServiceCheck[]){return{healthy:checks.filter(c=>c.ok===true).length,degraded:checks.filter(c=>c.ok===false).length,notConnected:checks.filter(c=>c.ok===null).length,checks};}
export const SAFE_REPAIRS=["Retry temporary failed API request","Clear expired application cache","Recover failed scheduled job","Restore failed queue consumer","Reconnect recoverable database connection","Repair unambiguous automation configuration"];
export function healingPlan(problem:string){
 const safe=SAFE_REPAIRS.find(s=>problem.toLowerCase().includes(s.split(" ")[0].toLowerCase()))||null;
 const dangerous=/migration|security policy|production config|delete|permission/i.test(problem);
 return{problem,severity:dangerous?"High":"Medium",approvedProcedure:dangerous?null:safe,canAutoRepair:!!safe&&!dangerous,
  steps:["Detect error","Identify root cause","Assess severity","Check approved procedure",dangerous?"Request authorised approval":"Execute safe repair","Verify resolved","Record repair and audit","Notify administrator","Roll back if repair causes problems"],
  guardrails:"Agent kabhi apni permissions change, monitoring disable, audit erase ya arbitrary production command execute nahi karega."};
}
export function websiteFinding(url:string,status:number|null,ms:number|null){return{url,status,ms,state:status===null?"Check failed":status>=500?"500 error":status===404?"404 broken link":status>=300?"Redirect, check loop":"Available",
 suggestion:status===404?"Authoritative replacement dhundein, guessed URL kabhi nahi. Verified low-risk correction hi auto apply hogi.":"Monitor karte rahen."};}
export function databaseGuardian(records:LocalRecord[],databaseConnected:boolean){const ids=new Set<string>();let dup=0;for(const r of records){if(ids.has(r.id))dup++;ids.add(r.id);}
 return{database:databaseConnected?"Connected":"Not connected, DATABASE_URL pending",records:records.length,duplicateIds:dup,integrity:dup?"Duplicate IDs found, human review":"No duplicate IDs in entered records",backup:databaseConnected?"Verify integrity and restore test before claiming success":"Backup not verified, database not connected",rule:"Business records kabhi auto-delete nahi honge."};}
// WhatsApp / Email / Reviews
export const WHATSAPP_CATEGORIES=["New Lead","Existing Customer","Visa Enquiry","Umrah Enquiry","Flight Ticket Enquiry","Tour Package Enquiry","Hotel Booking","Travel Insurance","Payment Enquiry","Complaint","General Question","Follow-up Required","Sales Opportunity","Spam or Irrelevant Message"];
export function classifyWhatsApp(text:string,custom:string[]=[]){const t=text.toLowerCase();
 const hit=custom.find(c=>t.includes(c.toLowerCase()));if(hit)return hit;
 if(/spam|lottery|prize|free money/.test(t))return"Spam or Irrelevant Message";
 if(/complaint|shikayat|refund|bad service/.test(t))return"Complaint";
 if(/umrah/.test(t))return"Umrah Enquiry";if(/visa/.test(t))return"Visa Enquiry";
 if(/flight|ticket|pnr/.test(t))return"Flight Ticket Enquiry";if(/hotel|room/.test(t))return"Hotel Booking";
 if(/insurance/.test(t))return"Travel Insurance";if(/tour|package/.test(t))return"Tour Package Enquiry";
 if(/payment|paid|invoice|balance/.test(t))return"Payment Enquiry";
 if(/follow|reminder|update/.test(t))return"Follow-up Required";
 if(/price|quote|book|buy/.test(t))return"Sales Opportunity";
 if(/hello|assalam|info|details/.test(t))return"New Lead";return"General Question";}
export const ATTRIBUTION_SOURCES=["Facebook Ads","Instagram Ads","Google Ads","Google Business Profile","Website","Organic Search","Referral","Direct WhatsApp","Existing Customer","Other","Unknown, never guessed"];
export function attribution(source?:string,campaignId?:string,adId?:string,clickId?:string){return{source:source&&ATTRIBUTION_SOURCES.includes(source)?source:"Unknown, never guessed",campaignId:campaignId||null,adId:adId||null,clickId:clickId||null,traceable:!!(campaignId||adId||clickId)};}
export function whatsappRouting(category:string,employees:{name:string;department?:string;available:boolean;workload:number}[]){
 const dept=/Visa/.test(category)?"Visa":/Umrah/.test(category)?"Umrah":/Flight/.test(category)?"Flights":/Complaint/.test(category)?"Support":"Sales";
 const pool=employees.filter(e=>e.available).sort((a,b)=>((b.department===dept?1:0)-(a.department===dept?1:0))||a.workload-b.workload);
 return{department:dept,assigned:pool[0]?.name??null,steps:["Category identify","Department check","Employee availability","Configurable routing assign","Salesperson notify","CRM record create","Follow-up workflow start","Outcome track"],manualOverride:true};}
export const FOLLOWUP_SCHEDULE=[{step:"Initial enquiry response",afterHours:0},{step:"First follow-up",afterHours:24},{step:"Second follow-up",afterHours:72},{step:"Final follow-up",afterHours:168},{step:"Long-term nurture",afterHours:720}];
export function followupAllowed(s:{responded:boolean;converted:boolean;optedOut:boolean;closed:boolean;templateApproved:boolean;windowOpen:boolean}){
 if(s.optedOut)return{allowed:false,reason:"Customer opt-out, follow-up stop."};
 if(s.responded||s.converted||s.closed)return{allowed:false,reason:"Customer responded, converted or closed, automation stop."};
 if(!s.windowOpen&&!s.templateApproved)return{allowed:false,reason:"Messaging window band hai, approved template zaroori hai."};
 return{allowed:true,reason:"Consent, template aur window rules pass."};}
export function classifyEmail(text:string){const t=text.toLowerCase();
 if(/complaint|urgent|refund/.test(t))return{category:"Customer complaint / urgent",priority:"High"};
 if(/booking confirm|pnr|ticket issued/.test(t))return{category:"Booking confirmation",priority:"High"};
 if(/payment|invoice|receipt/.test(t))return{category:"Payment notification",priority:"High"};
 if(/supplier|hotel confirm|airline/.test(t))return{category:"Supplier communication",priority:"Normal"};
 if(/visa|umrah|flight|tour|quote|enquiry|inquiry/.test(t))return{category:"New business enquiry",priority:"High"};
 return{category:"General",priority:"Normal"};}
export function reviewAnalysis(rating:number,text:string){const sentiment=rating>=4?"Positive":rating===3?"Neutral":"Negative";
 return{sentiment,escalate:rating<=2||/refund|fraud|scam|complaint/i.test(text),
  draft:`Assalam o Alaikum, Fly Aviation Travel ko feedback dene ka shukriya. ${rating<=2?"Aap ke tajurbe par afsos hai, hamari team masla check karke rabta karegi.":"Aap ki khidmat karke khushi hui."}`,
  policy:"Draft approval ke baad publish hoga. Fake reviews, rating manipulation ya sirf positive solicitation kabhi nahi."};}
// Calling + departments + performance
export function callingStats(records:LocalRecord[],employee?:string){const c=records.filter(r=>!r.deletedAt&&r.module==="calling"&&(!employee||r.employee===employee||r.owner===employee));
 const by=(v:string)=>c.filter(r=>(r.outcome||r.status)===v).length;
 return{assigned:c.length,attempted:c.length,connected:by("Connected"),unanswered:by("Unanswered"),busy:by("Busy"),invalid:by("Wrong Number"),
 callbacks:by("Callback Requested"),interested:by("Interested"),qualified:by("Qualified"),bookings:by("Booked"),
 revenue:c.reduce((a,r)=>a+(r.value??0),0),conversion:c.length?Math.round(by("Booked")/c.length*1000)/10:0,
 source:"Entered/imported calling records. Telephony provider connect hone par asal call records aayenge, manual record se call claim nahi hota."};}
export function callingUrdu(employee:string,records:LocalRecord[]){const s=callingStats(records,employee);
 return`${employee} ne ${s.assigned} assigned contacts mein se ${s.attempted} par call record ki. ${s.connected} successful connections huay, ${s.interested} interested customers mile aur ${s.bookings} bookings generate huin. Source: entered calling records.`;}
export const DEPARTMENTS=[
 {id:"marketing",name:"Marketing",kpis:["Leads","CPL","Conversions","ROAS"],track:["Campaigns","Budget","Qualified leads","Revenue","ROI"]},
 {id:"sales",name:"Sales",kpis:["Calls","Qualified leads","Sales","Revenue"],track:["Assigned leads","WhatsApp","Email","Follow-ups","Deals","Bookings","Lost"]},
 {id:"support",name:"Customer Support",kpis:["Response time","Resolution rate"],track:["Enquiries","Complaints","Pending tickets","Satisfaction"]},
 {id:"visa",name:"Visa Operations",kpis:["Applications processed","Completion"],track:["Country","Documents","Status","Deadlines","Approved","Rejected"]},
 {id:"umrah",name:"Umrah Operations",kpis:["Bookings","Payments","Service completion"],track:["Packages","Hotels","Transport","Documents","Groups"]},
 {id:"flights",name:"Flight Ticketing",kpis:["Issuance","Refunds","Cancellations"],track:["Enquiries","Reservations","PNR","Payments"]},
 {id:"tours",name:"Tours and Travel",kpis:["Reservations","Completion"],track:["Packages","Hotels","Transport","Schedules"]},
 {id:"finance",name:"Finance",kpis:["Collection","Reconciliation","Reporting"],track:["Revenue","Expenses","Profit","Receivables","Payables","Refunds"]},
 {id:"hr",name:"HR",kpis:["Attendance","Task completion"],track:["Employees","Leaves","Payroll records","Targets","Recruitment"]},
 {id:"management",name:"Management",kpis:["Company performance","Operational efficiency","Risk"],track:["Departments","Revenue","Expenses","Profit","Acquisition"]},
];
export function departmentSummary(records:LocalRecord[],dept:string){const mine=records.filter(r=>!r.deletedAt&&((r.department||"").toLowerCase()===dept.toLowerCase()||r.module===dept));
 return{department:dept,records:mine.length,value:mine.reduce((a,r)=>a+(r.value??0),0),open:mine.filter(r=>["New","Open","Unanswered","Follow-up due"].includes(r.status)).length,
 employees:[...new Set(mine.map(r=>r.employee||r.owner).filter(Boolean))]};}
export function performanceScore(input:{actual:number;target:number;quality:number;compliance:number;weightTarget?:number;weightQuality?:number;weightCompliance?:number}){
 const wt=input.weightTarget??0.6,wq=input.weightQuality??0.25,wc=input.weightCompliance??0.15;
 const attainment=input.target?Math.min(120,input.actual/input.target*100):0;
 const score=Math.round(attainment*wt+Math.min(100,input.quality)*wq+Math.min(100,input.compliance)*wc);
 return{score,attainment:Math.round(attainment),note:"Quantity ke sath quality, satisfaction aur compliance. Aik universal formula sab departments par nahi."};}
export function followupDetections(records:LocalRecord[],now=Date.now()){const out:{type:string;count:number;action:string}[]=[];
 const add=(type:string,pred:(r:LocalRecord)=>boolean,action:string)=>{const n=records.filter(r=>!r.deletedAt&&pred(r)).length;if(n)out.push({type,count:n,action});};
 add("Leads without follow-up",r=>r.module==="leads"&&["New","Open"].includes(r.status),"Assign owner, follow-up task banayein");
 add("Unanswered WhatsApp",r=>r.module==="whatsapp"&&r.status==="Unanswered","Human approval se reply karein");
 add("Unanswered email",r=>r.module==="communication"&&r.status==="Unanswered","Email draft approval se bhejein");
 add("Missed calls / callbacks",r=>r.module==="calling"&&["Unanswered","Callback Requested"].includes(r.outcome||r.status),"Callback schedule karein");
 add("Pending documents",r=>/document/i.test(r.status+r.detail),"Document collection task");
 add("Unpaid bookings",r=>r.module==="bookings"&&r.paymentStatus!=="Paid","Payment reminder approval se");
 add("Overdue tasks",r=>r.status==="Follow-up due"||(now-new Date(r.updatedAt).getTime()>7*864e5&&["New","Open"].includes(r.status)),"Manager escalation");
 add("Unanswered Google reviews",r=>/review/i.test(r.module+r.title)&&r.status!=="Resolved","Review draft assign karein");
 return out;}
export function jarvisCategory(text:string){const t=text.toLowerCase();
 if(/security scan|ip block|threat/.test(t))return{category:"Security and infrastructure action",confirmation:true};
 if(/send|bhejo|whatsapp kar|email kar/.test(t))return{category:"External communication",confirmation:true};
 if(/delete|refund|budget|approve|access do/.test(t))return{category:"Sensitive business action",confirmation:true};
 if(/assign|task banao|follow-up banao/.test(t))return{category:"Internal task creation",confirmation:false};
 if(/draft|likho|prepare/.test(t))return{category:"Drafting request",confirmation:false};
 if(/report|performance|sales|leads/.test(t))return{category:"Report request",confirmation:false};
 return{category:"Information request",confirmation:false};}
export function evidence(period:string,source:string,records:number,missing:string[]){return{period,source,lastUpdated:new Date().toISOString(),calculation:"Governed KPI layer, entered/imported records",records,missing};}
export const NOTIFICATION_CHANNELS=["In-app","Email","WhatsApp Business","Browser","Mobile push"];
export function notificationAllowed(prefs:{criticalSecurity:boolean;quietHours:boolean},isCriticalSecurity:boolean){return isCriticalSecurity?true:!prefs.quietHours;}
export type AuditV3={actor:string;action:string;at:string;record:string;previous?:string;next?:string;ip?:string;outcome:string;correlationId:string};
export function auditEntry(actor:string,action:string,record:string,outcome="success",previous="",next="",ip=""):AuditV3{
 return{actor,action,at:new Date().toISOString(),record,previous,next,ip,outcome,correlationId:`faa-${Date.now()}-${Math.random().toString(36).slice(2,8)}`};}
// Module 27 ML statistical layer
export function forecastV3(series:number[],label="Revenue"){
 if(series.length<3)return{label,status:"Insufficient data",estimate:null,low:null,high:null,points:series.length,
  message:"Reliable prediction ke liye kam az kam 3 historical points chahiye. Fabricated data par training kabhi nahi.",assumptions:"No prediction without validated data",accuracy:null};
 const n=series.length,xs=series.map((_,i)=>i),mx=xs.reduce((a,b)=>a+b,0)/n,my=series.reduce((a,b)=>a+b,0)/n;
 const slope=xs.reduce((a,x,i)=>a+(x-mx)*(series[i]-my),0)/(xs.reduce((a,x)=>a+(x-mx)**2,0)||1);
 const intercept=my-slope*mx,estimate=Math.max(0,intercept+slope*n);
 const residuals=series.map((y,i)=>y-(intercept+slope*i));const sd=Math.sqrt(residuals.reduce((a,r)=>a+r*r,0)/n);
 return{label,status:"Estimate, never verified result",estimate:Math.round(estimate),low:Math.round(Math.max(0,estimate-1.28*sd)),high:Math.round(estimate+1.28*sd),
  points:n,slope:Math.round(slope*100)/100,assumptions:"Linear trend, entered historical records only, seasonality/external market shamil nahi",accuracy:"Actual aane par forecast vs actual track hoga, misleading accuracy nahi"};
}
export function seriesFromRecords(records:LocalRecord[],module:string){const map=new Map<string,number>();
 for(const r of records.filter(r=>!r.deletedAt&&r.module===module)){const day=r.createdAt.slice(0,10);map.set(day,(map.get(day)??0)+(r.value??1));}
 return[...map.entries()].sort().map(([,v])=>v);}
export function leadConversionPrediction(r:LocalRecord){let p=20;const reasons:string[]=[];
 if(r.phone){p+=20;reasons.push("phone present");}if(r.service){p+=20;reasons.push("service known");}
 if(r.employee){p+=15;reasons.push("assigned");}if(r.status==="Qualified"){p+=20;reasons.push("qualified");}
 if(r.status==="Lost")p=2;if(r.status==="Booked"||r.status==="Won")p=98;
 return{probability:Math.min(98,p),reasons,use:"Prioritisation ke liye hai, customer ko auto-reject karne ke liye kabhi nahi",label:"Estimate"};}
export function anomalyV3(series:number[]){if(series.length<4)return{status:"Insufficient data",anomalies:[] as number[]};
 const mean=series.reduce((a,b)=>a+b,0)/series.length;const sd=Math.sqrt(series.reduce((a,v)=>a+(v-mean)**2,0)/series.length)||1;
 return{status:"Statistical control limits, mean plus/minus 2 SD",mean:Math.round(mean),sd:Math.round(sd),anomalies:series.map((v,i)=>Math.abs(v-mean)>2*sd?i:-1).filter(i=>i>=0)};}
export type Recommendation={title:string;problem:string;supportingData:string;whyItMatters:string;expectedImpact:string;confidence:string;suggestedActions:string[];department:string;suggestedRole:string;priority:string;approval:string;outcomeTracking:string};
export function recommendations(records:LocalRecord[]):Recommendation[]{const out:Recommendation[]=[];
 const un=records.filter(r=>r.module==="whatsapp"&&r.status==="Unanswered").length;
 const stale=records.filter(r=>r.module==="leads"&&["New","Open"].includes(r.status)).length;
 if(un)out.push({title:"Improve WhatsApp Lead Follow-up",problem:`${un} qualified/unanswered WhatsApp enquiries ka recorded follow-up nahi`,supportingData:`Entered WhatsApp records: ${un} unanswered`,whyItMatters:"Slow response se sales opportunity leak hoti hai",expectedImpact:"Potential improvement, guaranteed revenue nahi",confidence:"Medium, entered data par",suggestedActions:["Pending leads identify karein","Available sales representatives assign karein","High-intent pehle","Follow-up drafts approval se bhejein"],department:"Sales",suggestedRole:"Sales Manager",priority:"High",approval:"External message approval required",outcomeTracking:"Accepted/rejected/completed/actual impact record hoga"});
 if(stale)out.push({title:"Lead Leakage Recovery",problem:`${stale} leads New/Open hain`,supportingData:`Entered leads: ${stale}`,whyItMatters:"Uncontacted leads recoverable opportunity hain, actual revenue nahi",expectedImpact:"Estimate only",confidence:"Medium",suggestedActions:["Owner assign","SLA start","Follow-up task"],department:"Sales",suggestedRole:"Team Lead",priority:"High",approval:"Internal task level 2",outcomeTracking:"Outcome verified records se"});
 if(!out.length)out.push({title:"Data Connect Karein",problem:"Entered records kam hain, reliable recommendation ke liye data chahiye",supportingData:`Entered records: ${records.length}`,whyItMatters:"Baghair data prediction misleading hogi",expectedImpact:"Data quality improvement",confidence:"High",suggestedActions:["Records import karein","Integrations connect karein"],department:"Management",suggestedRole:"CEO / Super Admin",priority:"Normal",approval:"Credentials owner dega",outcomeTracking:"Records count track hoga"});
 return out;}
export function opportunities(records:LocalRecord[]){const byService:Record<string,number>={};
 for(const r of records.filter(r=>!r.deletedAt&&r.service))byService[r.service!]=(byService[r.service!]??0)+1;
 return Object.entries(byService).sort((a,b)=>b[1]-a[1]).map(([service,count])=>({opportunity:`${service} demand`,evidence:`${count} entered records`,priority:count>=5?"High":"Normal",action:"Capacity aur follow-up check karein",department:"Management",status:"Open",outcome:"Actual outcome baad mein record hoga"}));}
export const DECISION_LEVELS=[{level:1,rule:"AI analyse aur suggest kar sakta hai"},{level:2,rule:"AI internal reports aur tasks bana sakta hai"},{level:3,rule:"Predefined low-risk operational actions"},{level:4,rule:"CEO / authorised manager approval required"},{level:5,rule:"Restricted, additional verification. Financial transfer, ad budget, disciplinary, permanent IP block, destructive DB, sensitive external communication autonomous kabhi nahi"}];
export function decisionLevel(action:string){if(/transfer|budget|disciplinary|permanent.*block|delete.*database|bulk message/i.test(action))return 5;
 if(/refund|discount|access|external|send/i.test(action))return 4;if(/assign|follow-up|retry|cache/i.test(action))return 3;
 if(/report|task/i.test(action))return 2;return 1;}
export const ML_LIFECYCLE=["Authorised historical data collect","Data quality validate","Features prepare","Suitable model train","Unseen data validate","Performance evaluate","Model version register (MLflow when connected)","Approved model deploy","Production predictions monitor","Drift detect (Evidently when connected)","Justified retrain","Champion vs challenger compare","Underperforming rollback"];
export const MODEL_REGISTRY=[{model:"Statistical linear forecast (in-app)",version:"1.0",status:"Active, entered data",explainability:"Slope, interval, assumptions shown"},{model:"Lead conversion heuristic",version:"1.0",status:"Active, prioritisation only",explainability:"Reasons listed per lead"},{model:"Python FastAPI ML service",version:"0.1 scaffold",status:"Code ready in ai-service, not deployed on Vercel",explainability:"SHAP planned when trained on real data"},{model:"Deep learning classification",version:"Planned",status:"Pretrained model only when data and provider ready",explainability:"No training from scratch unnecessarily"}];
export const REPORT_SCHEDULE=[{cadence:"Daily",items:["BI summary","Sales predictions","Department performance","Pending opportunities","Security alerts"]},{cadence:"Weekly",items:["Performance analysis","Marketing recommendations","Sales forecasts","Employee trends"]},{cadence:"Monthly",items:["Revenue forecasts","Growth analysis","Retention","Model accuracy","Strategy"]}];
export const INTEGRATIONS_11=["WhatsApp Business Platform","Gmail / Google Workspace","Google Business Profile","Google Ads","Meta Ads","Google Analytics","Website lead forms","Telephony provider","Cloud storage","AI providers (Google AI Studio)","Email delivery provider"];
export function integrationStatus(name:string,envPresent:boolean){return{name,status:envPresent?"Credentials present, test required":"Not connected",auth:envPresent?"Pending verification":"Not authenticated",lastSync:null,lastError:null,permissions:"Least privilege, owner approved",webhook:"Signed, replay protection",syncHistory:[] as string[]};}
export const ADVISOR_QUESTIONS=["Is week FAA ko kya improve karna chahiye?","Potential sales kahan lose ho rahi hain?","Kis department ko attention chahiye?","Kon se employees improve kar rahe hain?","Sab se bari business opportunities kya hain?","Next month revenue ka estimate kya hai?","Sab se bare operational risks kya hain?","Kal management ko kya prioritise karna chahiye?"];
