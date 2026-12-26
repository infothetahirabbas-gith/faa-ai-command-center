import { NextResponse } from "next/server";
import * as P from "@/lib/performance";
export const dynamic="force-dynamic";
export function GET(){return NextResponse.json({status:"ok",version:P.PERF_VERSION,departments:P.DEPARTMENTS,deptKpis:P.DEPT_KPIS,agents:P.PERF_AGENTS.map(([name,responsibility])=>({name,responsibility})),database:process.env.DATABASE_URL?"configured":"not_connected",note:"Scores and awards calculate from entered closing reports and evidence only. No fake winners. Central database pending DATABASE_URL."});}
export async function POST(req:Request){const b=await req.json().catch(()=>({}));const reports=Array.isArray(b.reports)?b.reports:[];const evidence=Array.isArray(b.evidence)?b.evidence:[];
 return NextResponse.json({rankings:P.rankings(reports,evidence,b.period||"month"),departmentWinners:P.departmentWinners(reports,evidence,b.period||"month"),answer:typeof b.question==="string"?P.assistantPerformanceAnswer(b.question,reports,evidence,b.employees||[]):undefined,source:"Records supplied in request only"});}
