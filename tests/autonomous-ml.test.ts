import { describe, expect, it } from "vitest";
import * as A from "@/lib/autonomous";
import type { LocalRecord } from "@/lib/local";
const rec=(p:Partial<LocalRecord>):LocalRecord=>({id:"1",module:"leads",title:"Test lead",detail:"detail here",status:"New",owner:"",branch:"",value:null,createdAt:"2026-12-26T00:00:00Z",updatedAt:"2026-12-26T00:00:00Z",...p});
describe("v3 agents security health",()=>{
 it("10 agents with permissions",()=>{expect(A.AGENTS).toHaveLength(10);expect(A.AGENTS.every(a=>a.permissions.length>0)).toBe(true);});
 it("agent stats honest no run",()=>{const s=A.agentStats([],"chief");expect(s.status).toContain("no run");expect(s.successRate).toBeNull();});
 it("single fail never blocks, repeated throttles then temp block",()=>{
  const at=(n:number)=>Array.from({length:n},()=>({ip:"1.2.3.4",user:"x",ok:false,at:new Date().toISOString()}));
  expect(A.securityDecision(at(1),[],"1.2.3.4").action).toBe("allow");
  expect(A.securityDecision(at(5),[],"1.2.3.4").action).toBe("throttle");
  expect(A.securityDecision(at(10),[],"1.2.3.4").action).toBe("temporary-block");});
 it("permanent block approval and admin protection",()=>{
  expect(A.permanentBlockAllowed(1,"CEO",false).allowed).toBe(false);
  expect(A.permanentBlockAllowed(20,"",false).allowed).toBe(false);
  expect(A.permanentBlockAllowed(20,"CEO",true).allowed).toBe(false);
  expect(A.permanentBlockAllowed(20,"CEO",false).allowed).toBe(true);});
 it("allowlist and unblock",()=>{expect(A.securityDecision([], [{ip:"1.1.1.1",kind:"allow",permanent:false,reason:"office"}],"1.1.1.1").action).toBe("allow");
  expect(A.unblock([{ip:"1.1.1.1",kind:"block",permanent:false,reason:"x"}],"1.1.1.1","Admin").rules).toHaveLength(0);});
 it("health summary and healing guardrails",()=>{expect(A.healthSummary([{name:"a",ok:true,ms:1,detail:""},{name:"b",ok:null,ms:null,detail:""}]).notConnected).toBe(1);
  expect(A.healingPlan("database migration delete").canAutoRepair).toBe(false);
  expect(A.healingPlan("Retry temporary failed API request").canAutoRepair).toBe(true);});
 it("website finding never guessed url",()=>{expect(A.websiteFinding("https://x",404,10).suggestion).toContain("guessed URL kabhi nahi");});
 it("database guardian no auto delete",()=>{expect(A.databaseGuardian([rec({})],false).rule).toContain("auto-delete nahi");});
});
describe("communication departments performance",()=>{
 it("whatsapp 14 categories classify",()=>{expect(A.WHATSAPP_CATEGORIES).toHaveLength(14);
  expect(A.classifyWhatsApp("Umrah package price")).toBe("Umrah Enquiry");
  expect(A.classifyWhatsApp("visa chahiye")).toBe("Visa Enquiry");});
 it("attribution never guessed",()=>{expect(A.attribution().source).toContain("never guessed");expect(A.attribution("Google Ads","c1").traceable).toBe(true);});
 it("followup stop conditions",()=>{expect(A.followupAllowed({responded:false,converted:false,optedOut:true,closed:false,templateApproved:true,windowOpen:true}).allowed).toBe(false);
  expect(A.followupAllowed({responded:false,converted:false,optedOut:false,closed:false,templateApproved:false,windowOpen:false}).allowed).toBe(false);});
 it("email and review draft approval policy",()=>{expect(A.classifyEmail("urgent complaint refund").priority).toBe("High");
  expect(A.reviewAnalysis(1,"bad").escalate).toBe(true);expect(A.reviewAnalysis(5,"great").policy).toContain("Fake reviews");});
 it("calling stats and urdu from records",()=>{const rs=[rec({module:"calling",employee:"Ahmed",outcome:"Connected"}),rec({id:"2",module:"calling",employee:"Ahmed",outcome:"Booked",value:1000})];
  expect(A.callingStats(rs,"Ahmed").bookings).toBe(1);expect(A.callingUrdu("Ahmed",rs)).toContain("Ahmed ne 2 assigned");});
 it("departments A-J and performance quality",()=>{expect(A.DEPARTMENTS).toHaveLength(10);
  expect(A.performanceScore({actual:50,target:100,quality:100,compliance:100}).score).toBeLessThanOrEqual(70);});
 it("jarvis categories confirmation",()=>{expect(A.jarvisCategory("security scan karo").confirmation).toBe(true);
  expect(A.jarvisCategory("sales report do").confirmation).toBe(false);});
 it("critical notification not hidden",()=>{expect(A.notificationAllowed({criticalSecurity:true,quietHours:true},true)).toBe(true);});
});
describe("module 27 ml",()=>{
 it("forecast insufficient data honest",()=>{expect(A.forecastV3([10]).estimate).toBeNull();});
 it("forecast interval estimate labelled",()=>{const f=A.forecastV3([100,120,140,160]);expect(f.estimate).toBeGreaterThanOrEqual(180);expect(f.status).toContain("never verified");expect(f.low!).toBeLessThanOrEqual(f.high!);});
 it("lead prediction prioritisation only",()=>{expect(A.leadConversionPrediction(rec({phone:"0300",service:"Visa"})).use).toContain("auto-reject");});
 it("anomaly insufficient and detection",()=>{expect(A.anomalyV3([1,2]).status).toContain("Insufficient");
  expect(A.anomalyV3([10,10,10,10,10,100]).anomalies.length).toBeGreaterThan(0);});
 it("recommendation 12 fields outcome",()=>{const r=A.recommendations([rec({module:"whatsapp",status:"Unanswered"})])[0];
  expect(Object.keys(r)).toHaveLength(12);expect(r.expectedImpact).toContain("guaranteed revenue nahi");});
 it("decision levels restricted",()=>{expect(A.decisionLevel("permanent ip block")).toBe(5);expect(A.decisionLevel("sales report")).toBe(2);});
 it("integrations 11 honest",()=>{expect(A.INTEGRATIONS_11).toHaveLength(11);expect(A.integrationStatus("Meta Ads",false).status).toBe("Not connected");});
});
