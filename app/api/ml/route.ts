import { NextResponse } from "next/server";
import * as A from "@/lib/autonomous";
export const dynamic="force-dynamic";
export function GET(){return NextResponse.json({status:"ok",version:A.V3_VERSION,models:A.MODEL_REGISTRY,lifecycle:A.ML_LIFECYCLE,decisionLevels:A.DECISION_LEVELS,pythonService:"ai-service FastAPI scaffold in repo, not deployed on Vercel",note:"No fabricated training, no misleading accuracy, insufficient data stated."});}
export async function POST(req:Request){const b=await req.json().catch(()=>({}));
 const series=Array.isArray(b.series)?b.series.filter((x:unknown)=>typeof x==="number"):[];
 const text=typeof b.text==="string"?b.text:"";
 return NextResponse.json({forecast:A.forecastV3(series,b.label||"Revenue"),anomaly:A.anomalyV3(series),classification:text?A.classifyWhatsApp(text):null,source:"Series/text supplied in request only"});}
