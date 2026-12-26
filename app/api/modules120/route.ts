import {NextResponse} from "next/server";
import {CATALOG,M120_VERSION,MULTI_COMPANY,moduleStatus,moduleBlocker,statusCounts} from "@/lib/modules120";
export async function GET(){return NextResponse.json({ok:true,version:M120_VERSION,modules:CATALOG.length,range:"26-120",statusCounts:statusCounts(),database:process.env.DATABASE_URL?"configured":"not_connected",multiCompany:MULTI_COMPANY,catalog:CATALOG.map(([number,title])=>({number,title,status:moduleStatus(number),blocker:moduleBlocker(number)})),note:"Entered records stay browser-local until DATABASE_URL connects. No fake data, ever."});}
