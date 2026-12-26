import { NextResponse } from "next/server";
import * as A from "@/lib/autonomous";
export const dynamic="force-dynamic";
export function GET(){return NextResponse.json({status:"ok",version:A.V3_VERSION,agents:A.AGENTS.map(a=>({id:a.id,name:a.name,responsibility:a.responsibility,permissions:a.permissions,status:"Ready, entered records and real checks"})),integrations:A.INTEGRATIONS_11.map(n=>A.integrationStatus(n,false)),note:"Agents run over entered records and real health checks. External sync honest Not connected until credentials validate."});}
export async function POST(req:Request){const b=await req.json().catch(()=>({}));const records=Array.isArray(b.records)?b.records:[];
 return NextResponse.json({recommendations:A.recommendations(records),detections:A.followupDetections(records),opportunities:A.opportunities(records),source:"Records supplied in request only"});}
