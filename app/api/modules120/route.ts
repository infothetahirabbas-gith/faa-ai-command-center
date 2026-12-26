import {NextResponse} from "next/server";
import {CATALOG,M120_VERSION,MULTI_COMPANY} from "@/lib/modules120";
export async function GET(){return NextResponse.json({ok:true,version:M120_VERSION,modules:CATALOG.length,range:"26-120",database:process.env.DATABASE_URL?"configured":"not_connected",multiCompany:MULTI_COMPANY,note:"Entered records browser-local jab tak DATABASE_URL connect na ho. Fake data kabhi nahi."});}
