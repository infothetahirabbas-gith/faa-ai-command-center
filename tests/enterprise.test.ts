
import {describe,it,expect} from "vitest";
import * as E from "@/lib/enterprise";
const rec=(x:any)=>({id:x.id??"1",module:x.module??"leads",title:x.title??"Test record",detail:x.detail??"Detail text",status:x.status??"New",owner:x.owner??"",branch:x.branch??"Lahore",value:x.value??null,createdAt:x.createdAt??"2026-12-26T00:00:00Z",updatedAt:x.updatedAt??"2026-12-26T00:00:00Z",...x});
describe("enterprise permissions",()=>{
 it("CEO full, viewer view only",()=>{expect(E.can(E.ROLE_PERMISSIONS.CEO,{module:"finance",action:"export",aiTool:true})).toBe(true);expect(E.can(E.ROLE_PERMISSIONS["Read-only Viewer"],{module:"finance",action:"edit"})).toBe(false);});
 it("assigned and field restrictions",()=>{expect(E.can(E.ROLE_PERMISSIONS["Sales Employee"],{module:"sales",action:"edit",assignedTo:"Ali",user:"Sara"})).toBe(false);expect(E.can(E.ROLE_PERMISSIONS["Finance Employee"],{module:"finance",action:"view",field:"salary"})).toBe(false);});
 it("branch isolation",()=>{expect(E.can([{role:"Branch Manager",module:"*",actions:["view"],branch:"Lahore"}],{module:"sales",action:"view",branch:"Karachi"})).toBe(false);});
});
describe("crm finance marketing",()=>{
 it("lead lifecycle",()=>{expect(E.validLeadTransition("Generated","Assigned")).toBe(true);expect(E.validLeadTransition("Generated","Booked")).toBe(false);});
 it("duplicate and assignment",()=>{expect(E.duplicateGroups([rec({id:"1",phone:"0300-1"}),rec({id:"2",phone:"03001"})]).length).toBe(1);expect(E.assignLead([{name:"A",workload:5},{name:"B",workload:1}],{},"workload")?.name).toBe("B");});
 it("ledger balanced and reversal",()=>{const l=[{account:"Cash",debit:100,credit:0},{account:"Revenue",debit:0,credit:100}];expect(E.ledgerBalanced(l).balanced).toBe(true);expect(E.ledgerBalanced(E.reversal(l)).balanced).toBe(true);});
 it("profit never revenue alone",()=>{const f=E.financeSummary([rec({module:"bookings",status:"Confirmed",value:1000}),rec({module:"finance",title:"Supplier cost",detail:"supplier",value:600})]);expect(f.grossProfit).toBe(400);});
 it("marketing metrics",()=>{const m=E.marketingMetrics({spend:1000,impressions:10000,clicks:500,leads:50,qualified:25,bookings:5,revenue:5000,grossProfit:2000});expect(m.ctr).toBe(5);expect(m.cpl).toBe(20);expect(m.roas).toBe(5);});
 it("quotation is not booking",()=>{expect(E.isConfirmedBooking(rec({module:"bookings",status:"Quoted"}))).toBe(false);expect(E.quotationIsNotBooking(rec({module:"bookings",status:"Quoted"}))).toBe(true);});
});
describe("intelligence and scope",()=>{
 it("briefing, BI, forecast labelled",()=>{const rs=[rec({module:"whatsapp",status:"Unanswered"})];expect(E.ceoBriefing(rs).unansweredWhatsapp).toBe(1);expect(E.biFindings(rs).length).toBeGreaterThan(0);expect(E.forecast([10,20,30]).assumptions).toContain("entered");});
 it("approval, autopilot, meeting consent",()=>{expect(E.approvalRequired("refund")).toBe(true);expect(E.autopilotPlan("send",false,"k1").canExecute).toBe(false);expect(E.meetingActions("We decided final. Ali will send.",false).actions).toEqual([]);expect(E.meetingActions("We decided final. Ali will send.",true).actions.length).toBe(1);});
 it("portal own records only",()=>{expect(E.portalOwnRecords([rec({phone:"0300"}),rec({id:"2",phone:"0311"})],"0300").length).toBe(1);});
 it("scope freeze and journeys",()=>{expect(E.SCOPE_FREEZE).toContain("no new top-level");expect(E.E2E_JOURNEYS).toContain("Lead-to-Booking");});
 it("data quality and SLA",()=>{expect(E.dataQuality([rec({branch:""})]).length).toBeGreaterThan(0);expect(E.slaBreaches([rec({updatedAt:"2026-12-20T00:00:00Z"})],Date.parse("2026-12-26T00:00:00Z")).length).toBe(1);});
});
