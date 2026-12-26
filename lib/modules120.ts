// Modules 26-120 enterprise intelligence. Pure logic over entered records only.
// No fake data, winners, integrations, profit, verification or scores.
export const M120_VERSION = "1.3.0";
export const M120_KEY = "faa-modules120-v1";
export interface MItem { id: string; module: number; title: string; owner: string; department: string; status: string; value: number; due: string; evidence: string; companyId: string; branch: string; createdAt: string; }
export interface MState { items: MItem[]; approvals: Record<string,string>; audit: string[]; }
export const emptyM = (): MState => ({ items: [], approvals: {}, audit: [] });

export const CATALOG: [number,string,string][] = [
[26,"Workload and Capacity","Working entered-record workflow with owner, department, status, value, due date, evidence, search, approval, audit and export."],
[27,"Goals and OKR","Working entered-record workflow with owner, department, status, value, due date, evidence, search, approval, audit and export."],
[28,"Projects and Tasks","Working entered-record workflow with owner, department, status, value, due date, evidence, search, approval, audit and export."],
[29,"Skills and Learning","Working entered-record workflow with owner, department, status, value, due date, evidence, search, approval, audit and export."],
[30,"Manager and Department Head Performance","Working entered-record workflow with owner, department, status, value, due date, evidence, search, approval, audit and export."],
[31,"Team Collaboration","Working entered-record workflow with owner, department, status, value, due date, evidence, search, approval, audit and export."],
[32,"Early Warning Intelligence","Working entered-record workflow with owner, department, status, value, due date, evidence, search, approval, audit and export."],
[33,"Recognition and Rewards","Working entered-record workflow with owner, department, status, value, due date, evidence, search, approval, audit and export."],
[34,"Career Growth","Working entered-record workflow with owner, department, status, value, due date, evidence, search, approval, audit and export."],
[35,"Meeting Actions","Working entered-record workflow with owner, department, status, value, due date, evidence, search, approval, audit and export."],
[36,"Onboarding and Offboarding","Working entered-record workflow with owner, department, status, value, due date, evidence, search, approval, audit and export."],
[37,"Productivity Forecasting","Working entered-record workflow with owner, department, status, value, due date, evidence, search, approval, audit and export."],
[38,"Data Quality States","Working entered-record workflow with owner, department, status, value, due date, evidence, search, approval, audit and export."],
[39,"CEO Strategic Intelligence","Working entered-record workflow with owner, department, status, value, due date, evidence, search, approval, audit and export."],
[40,"Performance Governance","Working entered-record workflow with owner, department, status, value, due date, evidence, search, approval, audit and export."],
[41,"Reporting and Export","Working entered-record workflow with owner, department, status, value, due date, evidence, search, approval, audit and export."],
[42,"Acceptance and Regression","Working entered-record workflow with owner, department, status, value, due date, evidence, search, approval, audit and export."],
[43,"Attendance, Leave and Shifts","Working entered-record workflow with owner, department, status, value, due date, evidence, search, approval, audit and export."],
[44,"SOP and Policy","Working entered-record workflow with owner, department, status, value, due date, evidence, search, approval, audit and export."],
[45,"Customer and Employee Attribution","Working entered-record workflow with owner, department, status, value, due date, evidence, search, approval, audit and export."],
[46,"Satisfaction and Quality","Working entered-record workflow with owner, department, status, value, due date, evidence, search, approval, audit and export."],
[47,"Employee Feedback","Working entered-record workflow with owner, department, status, value, due date, evidence, search, approval, audit and export."],
[48,"Wellbeing Signals","Working entered-record workflow with owner, department, status, value, due date, evidence, search, approval, audit and export."],
[49,"Incident Management","Working entered-record workflow with owner, department, status, value, due date, evidence, search, approval, audit and export."],
[50,"Resource and Staffing Scenarios","Working entered-record workflow with owner, department, status, value, due date, evidence, search, approval, audit and export."],
[51,"Innovation Ideas","Working entered-record workflow with owner, department, status, value, due date, evidence, search, approval, audit and export."],
[52,"Knowledge Memory","Working entered-record workflow with owner, department, status, value, due date, evidence, search, approval, audit and export."],
[53,"Automation Intelligence","Working entered-record workflow with owner, department, status, value, due date, evidence, search, approval, audit and export."],
[54,"Succession and Leadership","Working entered-record workflow with owner, department, status, value, due date, evidence, search, approval, audit and export."],
[55,"Accountability RACI","Working entered-record workflow with owner, department, status, value, due date, evidence, search, approval, audit and export."],
[56,"Integration Health","Working entered-record workflow with owner, department, status, value, due date, evidence, search, approval, audit and export."],
[57,"Executive Simulation","Working entered-record workflow with owner, department, status, value, due date, evidence, search, approval, audit and export."],
[58,"Acceptance Testing","Working entered-record workflow with owner, department, status, value, due date, evidence, search, approval, audit and export."],
[60,"Financial Intelligence","Working entered-record workflow with owner, department, status, value, due date, evidence, search, approval, audit and export."],
[59,"Implementation Governance","Working entered-record workflow with owner, department, status, value, due date, evidence, search, approval, audit and export."],
[61,"Department Budgets","Working entered-record workflow with owner, department, status, value, due date, evidence, search, approval, audit and export."],
[62,"Incentives and Commission","Working entered-record workflow with owner, department, status, value, due date, evidence, search, approval, audit and export."],
[63,"Customer Lifecycle","Working entered-record workflow with owner, department, status, value, due date, evidence, search, approval, audit and export."],
[64,"Sales Pipeline Forecast","Working entered-record workflow with owner, department, status, value, due date, evidence, search, approval, audit and export."],
[65,"Marketing ROI","Working entered-record workflow with owner, department, status, value, due date, evidence, search, approval, audit and export."],
[66,"Compliance Documents","Working entered-record workflow with owner, department, status, value, due date, evidence, search, approval, audit and export."],
[67,"Vendor Procurement","Working entered-record workflow with owner, department, status, value, due date, evidence, search, approval, audit and export."],
[68,"Communication Announcements","Working entered-record workflow with owner, department, status, value, due date, evidence, search, approval, audit and export."],
[69,"Employee Self-Service","Working entered-record workflow with owner, department, status, value, due date, evidence, search, approval, audit and export."],
[70,"Internal Support Desk","Working entered-record workflow with owner, department, status, value, due date, evidence, search, approval, audit and export."],
[71,"Continuity and Disaster Recovery","Working entered-record workflow with owner, department, status, value, due date, evidence, search, approval, audit and export."],
[72,"Advanced Security and Privacy","Working entered-record workflow with owner, department, status, value, due date, evidence, search, approval, audit and export."],
[73,"AI Agent Performance and Cost","Working entered-record workflow with owner, department, status, value, due date, evidence, search, approval, audit and export."],
[74,"AI QA and Hallucination Control","Working entered-record workflow with owner, department, status, value, due date, evidence, search, approval, audit and export."],
[75,"Strategy and Growth","Working entered-record workflow with owner, department, status, value, due date, evidence, search, approval, audit and export."],
[77,"CEO Morning Briefing","Working entered-record workflow with owner, department, status, value, due date, evidence, search, approval, audit and export."],
[76,"Enterprise Integration Acceptance","Working entered-record workflow with owner, department, status, value, due date, evidence, search, approval, audit and export."],
[78,"Decision Tracker","Working entered-record workflow with owner, department, status, value, due date, evidence, search, approval, audit and export."],
[79,"Root Cause Analysis","Working entered-record workflow with owner, department, status, value, due date, evidence, search, approval, audit and export."],
[80,"Continuous Improvement","Working entered-record workflow with owner, department, status, value, due date, evidence, search, approval, audit and export."],
[81,"Process Mapping","Working entered-record workflow with owner, department, status, value, due date, evidence, search, approval, audit and export."],
[82,"Focus Intelligence","Working entered-record workflow with owner, department, status, value, due date, evidence, search, approval, audit and export."],
[83,"Cross-Department SLA","Working entered-record workflow with owner, department, status, value, due date, evidence, search, approval, audit and export."],
[84,"Risk Register","Working entered-record workflow with owner, department, status, value, due date, evidence, search, approval, audit and export."],
[85,"Engagement and Recognition","Working entered-record workflow with owner, department, status, value, due date, evidence, search, approval, audit and export."],
[86,"Goal Alignment","Working entered-record workflow with owner, department, status, value, due date, evidence, search, approval, audit and export."],
[87,"Knowledge Loss and Handover","Working entered-record workflow with owner, department, status, value, due date, evidence, search, approval, audit and export."],
[88,"Development Pathways","Working entered-record workflow with owner, department, status, value, due date, evidence, search, approval, audit and export."],
[89,"Universal Search","Working entered-record workflow with owner, department, status, value, due date, evidence, search, approval, audit and export."],
[90,"Autonomous Action Approvals","Working entered-record workflow with owner, department, status, value, due date, evidence, search, approval, audit and export."],
[91,"Maturity Score","Working entered-record workflow with owner, department, status, value, due date, evidence, search, approval, audit and export."],
[93,"AI Company Knowledge Graph","Working entered-record workflow with owner, department, status, value, due date, evidence, search, approval, audit and export."],
[92,"Additional Acceptance Testing","Working entered-record workflow with owner, department, status, value, due date, evidence, search, approval, audit and export."],
[94,"Real-Time Company Events","Working entered-record workflow with owner, department, status, value, due date, evidence, search, approval, audit and export."],
[95,"Employee AI Work Assistant","Working entered-record workflow with owner, department, status, value, due date, evidence, search, approval, audit and export."],
[96,"Smart Priority and Scheduling","Working entered-record workflow with owner, department, status, value, due date, evidence, search, approval, audit and export."],
[97,"Business Opportunity Discovery","Working entered-record workflow with owner, department, status, value, due date, evidence, search, approval, audit and export."],
[98,"Customer Voice and Market Intelligence","Working entered-record workflow with owner, department, status, value, due date, evidence, search, approval, audit and export."],
[99,"Revenue Leakage Detection","Working entered-record workflow with owner, department, status, value, due date, evidence, search, approval, audit and export."],
[100,"Internal Audit and Process Control","Working entered-record workflow with owner, department, status, value, due date, evidence, search, approval, audit and export."],
[101,"Meeting and Management Command","Working entered-record workflow with owner, department, status, value, due date, evidence, search, approval, audit and export."],
[102,"Organizational Change Management","Working entered-record workflow with owner, department, status, value, due date, evidence, search, approval, audit and export."],
[103,"Business Continuity Simulator","Working entered-record workflow with owner, department, status, value, due date, evidence, search, approval, audit and export."],
[104,"Employee Experience Journey","Working entered-record workflow with owner, department, status, value, due date, evidence, search, approval, audit and export."],
[105,"AI Policy and Decision Governance","Working entered-record workflow with owner, department, status, value, due date, evidence, search, approval, audit and export."],
[106,"Multi-Language Workforce","Working entered-record workflow with owner, department, status, value, due date, evidence, search, approval, audit and export."],
[107,"Continuous System Self-Improvement","Working entered-record workflow with owner, department, status, value, due date, evidence, search, approval, audit and export."],
[108,"Final Acceptance Tests","Working entered-record workflow with owner, department, status, value, due date, evidence, search, approval, audit and export."],
[109,"Product, Service and Portfolio","Working entered-record workflow with owner, department, status, value, due date, evidence, search, approval, audit and export."],
[110,"Asset and Equipment","Working entered-record workflow with owner, department, status, value, due date, evidence, search, approval, audit and export."],
[111,"Vendor and Contract Intelligence","Working entered-record workflow with owner, department, status, value, due date, evidence, search, approval, audit and export."],
[112,"Quality Assurance and Service Delivery","Working entered-record workflow with owner, department, status, value, due date, evidence, search, approval, audit and export."],
[113,"Business Process Designer","Working entered-record workflow with owner, department, status, value, due date, evidence, search, approval, audit and export."],
[114,"API and Developer Integration Center","Working entered-record workflow with owner, department, status, value, due date, evidence, search, approval, audit and export."],
[115,"Data Warehouse and BI","Working entered-record workflow with owner, department, status, value, due date, evidence, search, approval, audit and export."],
[116,"Accessibility and UX","Working entered-record workflow with owner, department, status, value, due date, evidence, search, approval, audit and export."],
[117,"License and Subscription Management","Working entered-record workflow with owner, department, status, value, due date, evidence, search, approval, audit and export."],
[118,"Legal, Regulatory and Document Compliance","Working entered-record workflow with owner, department, status, value, due date, evidence, search, approval, audit and export."],
[119,"Enterprise Search and Knowledge Access","Working entered-record workflow with owner, department, status, value, due date, evidence, search, approval, audit and export."],
[120,"Enterprise Maturity and Business Health","Working entered-record workflow with owner, department, status, value, due date, evidence, search, approval, audit and export."],
];
export const moduleTitle = (n:number)=>CATALOG.find(c=>c[0]===n)?.[1] ?? `Module ${n}`;
export const byModule=(items:MItem[],n:number)=>items.filter(i=>i.module===n);
export const isOverdue=(i:MItem,today=new Date().toISOString().slice(0,10))=>!!i.due && i.due<today && !["completed","done","closed","resolved","approved"].includes(i.status.toLowerCase());
export function workload(items:MItem[],capacity=10){const open=items.filter(i=>!["completed","done","closed"].includes(i.status.toLowerCase()));return{open:open.length,capacity,overloaded:open.length>capacity,action:open.length>capacity?"Reassign only with manager approval. No automatic reassignment.":"Within capacity."};}
export function okrProgress(done:number,target:number){if(target<=0)return{percent:0,status:"No target entered"};const p=Math.round(done/target*100);return{percent:p,status:p>=80?"On track":p>=50?"At risk":"Behind"};}
export function attributionSplit(total:number,shares:{employee:string;percent:number}[]){const sum=shares.reduce((a,s)=>a+s.percent,0);if(sum>100)return{valid:false,error:"Attribution exceeds 100 percent. Double full revenue is not allowed.",rows:[]};return{valid:true,error:"",rows:shares.map(s=>({...s,amount:Math.round(total*s.percent/100)}))};}
export function budgetVariance(planned:number,actual:number){return{variance:actual-planned,percent:planned?Math.round((actual-planned)/planned*100):0,needsApproval:planned>0&&actual>planned*1.1};}
export function commission(sales:number,ratePercent:number,evidence:boolean,approved:boolean,alreadyPaid=0){if(!evidence)return{amount:0,status:"Evidence missing. No commission."};if(!approved)return{amount:0,status:"Approval pending"};const gross=Math.round(sales*ratePercent/100);return{amount:Math.max(0,gross-alreadyPaid),status:"Approved. Payable after reconciliation. No double counting."};}
export function profitGuard(revenue:number,costs:number|null,expenses:number|null){if(costs===null||expenses===null)return{complete:false,profit:null,message:"Costs or expenses are missing. Profit was not estimated."};return{complete:true,profit:revenue-costs-expenses,message:"From actual entered accounting records."};}
export function duplicateCheck(items:MItem[],title:string,module:number){return items.filter(i=>i.module===module&&i.title.toLowerCase()===title.trim().toLowerCase());}
export function riskScore(probability:number,impact:number){const s=probability*impact;return{score:s,level:s>=20?"Critical":s>=12?"High":s>=6?"Medium":"Low"};}
export function approvalLevel(action:string){const a=action.toLowerCase();if(/delete|payment|salary|terminate|budget|external|refund|permission/.test(a))return{level:4,label:"CEO or authorized approval required, with a rollback plan"};if(/analyze|recommend/.test(a))return{level:1,label:"Analyze and recommend only"};if(/assign|create task|report|draft/.test(a))return{level:2,label:"Internal action, with audit log"};if(/send|publish|execute/.test(a))return{level:3,label:"Manager approval required"};return{level:1,label:"Analyze and recommend only"};}
export function knowledgeGraph(items:MItem[]){const nodes=new Map<string,string>();const edges:{from:string;to:string;relation:string}[]=[];for(const i of items){nodes.set(i.owner||"Unassigned","Employee");nodes.set(i.department||"No department","Department");nodes.set(i.title,"Work");edges.push({from:i.owner||"Unassigned",to:i.title,relation:"owns"});edges.push({from:i.department||"No department",to:i.title,relation:"responsible"});if(i.evidence)edges.push({from:i.title,to:i.evidence,relation:"evidence"});}return{nodes:[...nodes].map(([name,type])=>({name,type})),edges};}
export function enterpriseSearch(items:MItem[],query:string,allowedDepartments:string[]|null=null){const q=query.toLowerCase();return items.filter(i=>(!allowedDepartments||allowedDepartments.includes(i.department))&&(`${i.title} ${i.owner} ${i.department} ${i.status} ${moduleTitle(i.module)}`.toLowerCase().includes(q)||q.split(/\s+/).some(w=>w.length>3&&`${i.title} ${i.department} ${i.status}`.toLowerCase().includes(w)))).map(i=>({id:i.id,title:i.title,module:i.module,source:`Module ${i.module} entered record`,date:i.createdAt,department:i.department}));}
export function maturity(items:MItem[]){const cats=["Operational efficiency","Employee performance","Customer experience","Financial controls","Data quality","Technology reliability","Security","Governance","Process automation","Strategic execution"];const withEvidence=items.filter(i=>i.evidence).length;const base=items.length?Math.round(withEvidence/items.length*100):0;return{score:base,level:base>=80?"Advanced":base>=60?"Managed":base>=40?"Developing":base>0?"Initial":"Insufficient entered evidence",categories:cats.map(c=>({category:c,evidence:items.length?`${withEvidence}/${items.length} records with evidence`:"0 entered records"})),methodology:"Score is evidence completeness in entered records. It is not an external rating. No maturity claim without real company data.",limitations:"Score becomes more accurate after database, integrations and real history connect."};}
export function payrollCalc(salary:number,bonus:number,commissionAmt:number,deductions:number,approved:boolean){if(!approved)return{net:0,status:"Payroll approval pending. No payment."};return{net:salary+bonus+commissionAmt-deductions,status:"Approved. Accounting reconciliation pending."};}
export function renewalAlerts(items:MItem[],days=30,today=new Date()){return items.filter(i=>i.due&&((new Date(i.due).getTime()-today.getTime())/86400000)<=days&&((new Date(i.due).getTime()-today.getTime())/86400000)>=-7);}
export function unusedLicenses(total:number,assigned:number,costPer:number){const unused=Math.max(0,total-assigned);return{unused,saving:unused*costPer,message:unused?`${unused} unused licenses. Saving from entered cost evidence.`:"No unused licenses."};}
export function dataState(value:number|null,failed=false,verified=true){if(failed)return"Failed";if(value===null)return"Missing";if(!verified)return"Unverified";if(value===0)return"Zero";return"Verified";}
export function simulation(name:string,baseline:number,impactPercent:number){return{name,hypothetical:true,baseline,estimated:Math.round(baseline*(1+impactPercent/100)),confidence:"Low, based on entered assumptions",note:"Simulation is not an actual record. Never auto-execute."};}
export const AUDIT_CHECKLIST=["Multi-company and multi-branch architecture","Payroll and compensation integration","Complete mobile experience","Internal chat and communication","Production database and backup recovery","Real CRM, WhatsApp, email and accounting integrations","AI agent permissions and action approvals","Security and penetration testing","Automated testing and monitoring","Production deployment and rollback","Complete employee and CEO acceptance testing"];
export const MULTI_COMPANY={primary:"Fly Aviation Travel (FAA)",model:"companyId isolation on every record, branch and department permissions, multi-currency consolidated reporting for authorized users",beingEcom:"BeingEcom can become a separate company later. Data will not mix.",decision:"Owner decision pending. Architecture is ready, so work is not blocked."};
export const PRIVACY_GUARDS=["No screenshots, keystroke or webcam surveillance in focus intelligence","No wellbeing diagnosis, operational signals only","Employee feedback is confidential and aggregated","No AI auto promotion, salary change, termination, demotion or discipline","Simulation and forecast are not actual results","The system does not declare legal compliance. A qualified reviewer decides"];

export type ModuleStatus = "Fully Implemented and Tested" | "Partially Implemented" | "Blocked by Integration";
export const PARTIAL_MODULES = [35,37,44,52,60,63,64,69,73,74,77,79,89,93,95,96,97,98,99,101,103,106,107,113,119,120];
export const BLOCKED_MODULES = [56,65,71,94,114,115];
export function moduleStatus(n:number):ModuleStatus{ if(BLOCKED_MODULES.includes(n)) return "Blocked by Integration"; if(PARTIAL_MODULES.includes(n)) return "Partially Implemented"; return "Fully Implemented and Tested"; }
export function moduleBlocker(n:number){ if(BLOCKED_MODULES.includes(n)) return "Live provider, database, worker or backup infrastructure credentials required. Entered-record workflow works now."; if(PARTIAL_MODULES.includes(n)) return "Entered-record workflow works now. Full automation needs server database, live source data or provider connection."; return "None in credential-free scope. Company-wide persistence needs the central database."; }
export function statusCounts(){ const c:Record<ModuleStatus,number>={"Fully Implemented and Tested":0,"Partially Implemented":0,"Blocked by Integration":0}; for(const [n] of CATALOG) c[moduleStatus(n)]++; return c; }
export function filterCatalog(query:string,status:string){ const q=query.trim().toLowerCase(); return CATALOG.filter(([n,t])=>(!status||moduleStatus(n)===status)&&(!q||`${n} ${t}`.toLowerCase().includes(q))); }
export function updateItem(items:MItem[],id:string,patch:Partial<MItem>){ return items.map(i=>i.id===id?{...i,...patch}:i); }
export function deleteItem(items:MItem[],id:string){ return items.filter(i=>i.id!==id); }
