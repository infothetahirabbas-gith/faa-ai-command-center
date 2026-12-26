// Modules 26-120 enterprise intelligence. Pure logic over entered records only.
// No fake data, winners, integrations, profit, verification or scores.
export const M120_VERSION = "1.2.0";
export const M120_KEY = "faa-modules120-v1";
export interface MItem { id: string; module: number; title: string; owner: string; department: string; status: string; value: number; due: string; evidence: string; companyId: string; branch: string; createdAt: string; }
export interface MState { items: MItem[]; approvals: Record<string,string>; audit: string[]; }
export const emptyM = (): MState => ({ items: [], approvals: {}, audit: [] });

export const CATALOG: [number,string,string][] = [
[26,"Workload and Capacity","Overload flag, manager approval, reassign suggestion, capacity entered records se."],
[27,"Goals and OKR","On track, at risk, behind, progress evidence ke sath."],
[28,"Projects and Tasks","Dependencies, milestones, delay risk, owner."],
[29,"Skills and Learning","Skill plans, training measure, completion evidence."],
[30,"Manager and Department Head Performance","Manager Month, 3 Months, 6 Months, Year, resources context ke sath."],
[31,"Team Collaboration","Bottlenecks, handover quality. Message volume quality nahi hai."],
[32,"Early Warning Intelligence","Evidence, prediction aur confirmed problem alag alag."],
[33,"Recognition and Rewards","Certificates, badges, points. Financial reward approval ke baghair nahi."],
[34,"Career Growth","Growth paths. Auto promotion, salary ya termination kabhi nahi."],
[35,"Meeting Actions","Transcript ya notes se actions. Attended claim kabhi nahi."],
[36,"Onboarding and Offboarding","Access revoke, asset handover, checklist."],
[37,"Productivity Forecasting","Forecast confidence aur limitations ke sath, guarantee nahi."],
[38,"Data Quality States","Zero, missing, failed aur unverified alag alag."],
[39,"CEO Strategic Intelligence","Top 10 weekly, compare, source aur freshness."],
[40,"Performance Governance","Challenge, human review. Auto termination, salary, demotion, discipline kabhi nahi."],
[41,"Reporting and Export","PDF print, Excel CSV, period, timestamp, source."],
[42,"Acceptance and Regression","Har workflow test evidence ke sath."],
[43,"Attendance, Leave and Shifts","Check in out, overtime, holidays, correction. Approved leave par penalty nahi, attendance productivity nahi."],
[44,"SOP and Policy","Latest approved version, outdated flag, owner, review date."],
[45,"Customer and Employee Attribution","Shared attribution transparent, double full revenue kabhi nahi."],
[46,"Satisfaction and Quality","Evidence based, sirf sentiment par faisla nahi."],
[47,"Employee Feedback","Confidential, anonymous option, aggregated reporting."],
[48,"Wellbeing Signals","Operational signals only. Diagnosis ya secret monitoring kabhi nahi."],
[49,"Incident Management","Duplicate detection, escalation, root cause."],
[50,"Resource and Staffing Scenarios","Assumptions aur confidence saaf likhe."],
[51,"Innovation Ideas","Duplicate check, value, recognition."],
[52,"Knowledge Memory","Semantic search, source, approved aur unverified alag."],
[53,"Automation Intelligence","Sensitive automation approval ke baghair nahi."],
[54,"Succession and Leadership","Evidence, HR review. Auto promote kabhi nahi."],
[55,"Accountability RACI","Responsible, Accountable, Consulted, Informed gaps."],
[56,"Integration Health","Observability, reconciliation. Missing data fabricate kabhi nahi."],
[57,"Executive Simulation","Hypothetical baseline, impact, risks, confidence, alternatives. Auto execute kabhi nahi."],
[60,"Financial Intelligence","Actual accounting records. Incomplete data par profit estimate nahi."],
[61,"Department Budgets","Actual vs planned, variance, approval."],
[62,"Incentives and Commission","Eligibility, formula, evidence, approval, reconciliation, double count nahi."],
[63,"Customer Lifecycle","Stage, retention, repeat, inactivity evidence se."],
[64,"Sales Pipeline Forecast","Actual aur predicted alag alag."],
[65,"Marketing ROI","Reliable attribution par hi ROI, guess nahi."],
[66,"Compliance Documents","Expiry, version, audit. Legal compliance declare nahi karta."],
[67,"Vendor Procurement","Vendor, purchase, approval, delivery, payment."],
[68,"Communication Announcements","Targeted announcement, acknowledgment tracking."],
[69,"Employee Self-Service","Profile, leave, payslip request, documents own only."],
[70,"Internal Support Desk","Routing, SLA, satisfaction."],
[71,"Continuity and Disaster Recovery","Backup verified tab hi jab restore test pass ho."],
[72,"Advanced Security and Privacy","No secret personal monitoring, access logs, least privilege."],
[73,"AI Agent Performance and Cost","Token, API cost, success, failure entered usage se."],
[74,"AI QA and Hallucination Control","Evidence check, human correction, evaluation."],
[75,"Strategy and Growth","Quarterly, annual, barriers, owners."],
[77,"CEO Morning Briefing","Voice aur text, Urdu, source freshness ke sath."],
[78,"Decision Tracker","Implemented aur sirf discussed alag alag."],
[79,"Root Cause Analysis","Confirmed cause aur hypothesis alag alag."],
[80,"Continuous Improvement","Benefit, effort, risk, measure."],
[81,"Process Mapping","Bottlenecks, single point of failure."],
[82,"Focus Intelligence","Privacy first. Screenshots, keystroke ya webcam surveillance kabhi nahi."],
[83,"Cross-Department SLA","Handover SLA, breach, escalation."],
[84,"Risk Register","Probability, impact, owner, mitigation."],
[85,"Engagement and Recognition","Popularity performance score nahi hai."],
[86,"Goal Alignment","Company, department, team, employee, task, outcome chain."],
[87,"Knowledge Loss and Handover","Handover readiness. Departure assume nahi karta."],
[88,"Development Pathways","30, 60, 90 day plans measure ke sath."],
[89,"Universal Search","Permission-aware, source link ke sath."],
[90,"Autonomous Action Approvals","Levels 1 to 4, logs, rollback."],
[91,"Maturity Score","Transparent methodology, external rating nahi."],
[93,"AI Company Knowledge Graph","Employees, departments, tasks, customers, goals relationships."],
[94,"Real-Time Company Events","Task, report, booking, budget, integration events alerts."],
[95,"Employee AI Work Assistant","Own authorized data, daily plan, urgent tasks, closing draft."],
[96,"Smart Priority and Scheduling","Urgency, importance, deadline, capacity, customer impact."],
[97,"Business Opportunity Discovery","Evidence, estimated impact, assumptions, next steps."],
[98,"Customer Voice and Market Intelligence","Verified facts aur AI hypothesis alag alag."],
[99,"Revenue Leakage Detection","Missed follow-up, abandoned leads, unbilled, human review."],
[100,"Internal Audit and Process Control","Tamper-evident audit, findings, corrective actions."],
[101,"Meeting and Management Command","Agenda, decisions, actions, commitments, follow-up."],
[102,"Organizational Change Management","Owner, reason, affected, training, adoption."],
[103,"Business Continuity Simulator","Simulations asal records se alag, impact estimate."],
[104,"Employee Experience Journey","Recruitment se offboarding, process gaps."],
[105,"AI Policy and Decision Governance","Read, analyze, recommend, execute, approval, prohibited."],
[106,"Multi-Language Workforce","English, Urdu, configurable, timezone aur currency."],
[107,"Continuous System Self-Improvement","Backlog priority impact effort owner. Auto code, permission, database, deploy kabhi nahi."],
[109,"Product, Service and Portfolio","Pricing, packages, profitability, demand, trends."],
[110,"Asset and Equipment","Assignment, maintenance, warranty, return history."],
[111,"Vendor and Contract Intelligence","Renewals, obligations, SLA, performance, risks."],
[112,"Quality Assurance and Service Delivery","Error, rework, complaints, SOP compliance."],
[113,"Business Process Designer","Visual workflow, triggers, conditions, version, test, rollback."],
[114,"API and Developer Integration Center","Keys, webhooks, health, logs, rate limits, retry. Secrets kabhi expose nahi."],
[115,"Data Warehouse and BI","Lineage, refresh timestamp, source, scheduled reports."],
[116,"Accessibility and UX","Keyboard, screen reader, contrast, reduced motion, customizable."],
[117,"License and Subscription Management","Renewals, unused licenses, cost saving evidence se."],
[118,"Legal, Regulatory and Document Compliance","Expiry, owner, review, version. Legal decision qualified reviewer ka."],
[119,"Enterprise Search and Knowledge Access","Natural language, permission, source records."],
[120,"Enterprise Maturity and Business Health","Methodology, evidence, limitations, historical compare."],
];
export const moduleTitle = (n:number)=>CATALOG.find(c=>c[0]===n)?.[1] ?? `Module ${n}`;
export const byModule=(items:MItem[],n:number)=>items.filter(i=>i.module===n);
export const isOverdue=(i:MItem,today=new Date().toISOString().slice(0,10))=>!!i.due && i.due<today && !["completed","done","closed","resolved","approved"].includes(i.status.toLowerCase());
export function workload(items:MItem[],capacity=10){const open=items.filter(i=>!["completed","done","closed"].includes(i.status.toLowerCase()));return{open:open.length,capacity,overloaded:open.length>capacity,action:open.length>capacity?"Manager approval se reassign karein, auto reassign nahi.":"Capacity ke andar hai."};}
export function okrProgress(done:number,target:number){if(target<=0)return{percent:0,status:"No target entered"};const p=Math.round(done/target*100);return{percent:p,status:p>=80?"On track":p>=50?"At risk":"Behind"};}
export function attributionSplit(total:number,shares:{employee:string;percent:number}[]){const sum=shares.reduce((a,s)=>a+s.percent,0);if(sum>100)return{valid:false,error:"Attribution 100 percent se zyada hai, double full revenue allowed nahi.",rows:[]};return{valid:true,error:"",rows:shares.map(s=>({...s,amount:Math.round(total*s.percent/100)}))};}
export function budgetVariance(planned:number,actual:number){return{variance:actual-planned,percent:planned?Math.round((actual-planned)/planned*100):0,needsApproval:planned>0&&actual>planned*1.1};}
export function commission(sales:number,ratePercent:number,evidence:boolean,approved:boolean,alreadyPaid=0){if(!evidence)return{amount:0,status:"Evidence missing, commission nahi"};if(!approved)return{amount:0,status:"Approval pending"};const gross=Math.round(sales*ratePercent/100);return{amount:Math.max(0,gross-alreadyPaid),status:"Approved, reconciliation ke baad payable, double count nahi"};}
export function profitGuard(revenue:number,costs:number|null,expenses:number|null){if(costs===null||expenses===null)return{complete:false,profit:null,message:"Costs ya expenses missing hain, profit estimate nahi kiya gaya."};return{complete:true,profit:revenue-costs-expenses,message:"Actual entered accounting records se."};}
export function duplicateCheck(items:MItem[],title:string,module:number){return items.filter(i=>i.module===module&&i.title.toLowerCase()===title.trim().toLowerCase());}
export function riskScore(probability:number,impact:number){const s=probability*impact;return{score:s,level:s>=20?"Critical":s>=12?"High":s>=6?"Medium":"Low"};}
export function approvalLevel(action:string){const a=action.toLowerCase();if(/delete|payment|salary|terminate|budget|external|refund|permission/.test(a))return{level:4,label:"CEO ya authorized approval zaroori, rollback plan ke sath"};if(/analyze|recommend/.test(a))return{level:1,label:"Analyze aur recommend only"};if(/assign|create task|report|draft/.test(a))return{level:2,label:"Internal action, log ke sath"};if(/send|publish|execute/.test(a))return{level:3,label:"Manager approval zaroori"};return{level:1,label:"Analyze aur recommend only"};}
export function knowledgeGraph(items:MItem[]){const nodes=new Map<string,string>();const edges:{from:string;to:string;relation:string}[]=[];for(const i of items){nodes.set(i.owner||"Unassigned","Employee");nodes.set(i.department||"No department","Department");nodes.set(i.title,"Work");edges.push({from:i.owner||"Unassigned",to:i.title,relation:"owns"});edges.push({from:i.department||"No department",to:i.title,relation:"responsible"});if(i.evidence)edges.push({from:i.title,to:i.evidence,relation:"evidence"});}return{nodes:[...nodes].map(([name,type])=>({name,type})),edges};}
export function enterpriseSearch(items:MItem[],query:string,allowedDepartments:string[]|null=null){const q=query.toLowerCase();return items.filter(i=>(!allowedDepartments||allowedDepartments.includes(i.department))&&(`${i.title} ${i.owner} ${i.department} ${i.status} ${moduleTitle(i.module)}`.toLowerCase().includes(q)||q.split(/\s+/).some(w=>w.length>3&&`${i.title} ${i.department} ${i.status}`.toLowerCase().includes(w)))).map(i=>({id:i.id,title:i.title,module:i.module,source:`Module ${i.module} entered record`,date:i.createdAt,department:i.department}));}
export function maturity(items:MItem[]){const cats=["Operational efficiency","Employee performance","Customer experience","Financial controls","Data quality","Technology reliability","Security","Governance","Process automation","Strategic execution"];const withEvidence=items.filter(i=>i.evidence).length;const base=items.length?Math.round(withEvidence/items.length*100):0;return{score:base,level:base>=80?"Advanced":base>=60?"Managed":base>=40?"Developing":base>0?"Initial":"Insufficient entered evidence",categories:cats.map(c=>({category:c,evidence:items.length?`${withEvidence}/${items.length} records with evidence`:"0 entered records"})),methodology:"Score entered records mein evidence completeness par hai, external rating nahi. Asal company data ke baghair maturity claim nahi.",limitations:"Database, integrations aur asal history connect hone par score zyada accurate hoga."};}
export function payrollCalc(salary:number,bonus:number,commissionAmt:number,deductions:number,approved:boolean){if(!approved)return{net:0,status:"Payroll approval pending, payment nahi"};return{net:salary+bonus+commissionAmt-deductions,status:"Approved, accounting reconciliation baqi"};}
export function renewalAlerts(items:MItem[],days=30,today=new Date()){return items.filter(i=>i.due&&((new Date(i.due).getTime()-today.getTime())/86400000)<=days&&((new Date(i.due).getTime()-today.getTime())/86400000)>=-7);}
export function unusedLicenses(total:number,assigned:number,costPer:number){const unused=Math.max(0,total-assigned);return{unused,saving:unused*costPer,message:unused?`${unused} unused licenses, saving evidence entered cost se.`:"Koi unused license nahi."};}
export function dataState(value:number|null,failed=false,verified=true){if(failed)return"Failed";if(value===null)return"Missing";if(!verified)return"Unverified";if(value===0)return"Zero";return"Verified";}
export function simulation(name:string,baseline:number,impactPercent:number){return{name,hypothetical:true,baseline,estimated:Math.round(baseline*(1+impactPercent/100)),confidence:"Low, entered assumptions par",note:"Simulation asal record nahi hai, auto execute kabhi nahi."};}
export const AUDIT_CHECKLIST=["Multi-company and multi-branch architecture","Payroll and compensation integration","Complete mobile experience","Internal chat and communication","Production database and backup recovery","Real CRM, WhatsApp, email and accounting integrations","AI agent permissions and action approvals","Security and penetration testing","Automated testing and monitoring","Production deployment and rollback","Complete employee and CEO acceptance testing"];
export const MULTI_COMPANY={primary:"Fly Aviation Travel (FAA)",model:"companyId isolation har record par, branch aur department permissions, multi-currency consolidated reporting authorized users ke liye",beingEcom:"BeingEcom future mein separate company ban sakti hai, data mix nahi hoga",decision:"Tahir decision pending, architecture ready hai is liye kaam block nahi"};
export const PRIVACY_GUARDS=["Focus intelligence mein screenshots, keystroke ya webcam surveillance nahi","Wellbeing diagnosis nahi, sirf operational signals","Employee feedback confidential aur aggregated","AI auto promotion, salary, termination, demotion ya discipline nahi","Simulation aur forecast asal result nahi","Legal compliance system declare nahi karta, qualified reviewer faisla karega"];
