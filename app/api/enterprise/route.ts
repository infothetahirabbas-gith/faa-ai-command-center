
import {NextResponse} from "next/server";
import * as E from "@/lib/enterprise";
export async function GET(){return NextResponse.json({status:process.env.DATABASE_URL?"database_configured":"not_connected",version:E.ENTERPRISE_VERSION,roles:E.ROLES,sla:E.SLA_POLICIES,apiPlatform:E.API_PLATFORM,aiGovernance:E.AI_GOVERNANCE,continuity:E.CONTINUITY,scopeFreeze:E.SCOPE_FREEZE,missing:["DATABASE_URL","AUTH_SECRET","GEMINI_API_KEY","WhatsApp Business credentials","Meta Ads","Google Ads","Telephony","Email provider"],note:"Honest status. No integration is claimed operational without credentials and a successful sync."});}
export async function POST(req:Request){const body=await req.json().catch(()=>({}));const records=Array.isArray(body.records)?body.records:[];return NextResponse.json({briefing:E.ceoBriefing(records),finance:E.financeSummary(records),findings:E.biFindings(records),dataQuality:E.dataQuality(records),source:"Records supplied in request, governed calculations only"});}
