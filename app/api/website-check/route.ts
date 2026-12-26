import { NextResponse } from "next/server";
import { websiteFinding } from "@/lib/autonomous";
export const dynamic="force-dynamic";
// Real public fetch checks only. Allowlisted company sites plus own routes.
const TARGETS=["https://flyaviationtravel.com/","https://faatravel.vercel.app/","https://faa-ai-command-center.vercel.app/","https://faa-ai-command-center.vercel.app/whatsapp/","https://faa-ai-command-center.vercel.app/assistant/"];
export async function GET(){
 const sites=await Promise.all(TARGETS.map(async(url)=>{const t=Date.now();
  try{const r=await fetch(url,{redirect:"follow",signal:AbortSignal.timeout(10000),headers:{"user-agent":"FAA-Website-Guardian/0.9"}});
   return websiteFinding(url,r.status,Date.now()-t);}
  catch{return websiteFinding(url,null,Date.now()-t);}}));
 return NextResponse.json({status:"ok",data:{sites},checkedAt:new Date().toISOString(),note:"Real fetch checks. Broken link replacement kabhi guessed nahi, verified low-risk correction hi auto."});
}
