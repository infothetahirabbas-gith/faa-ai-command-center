
import { NextResponse } from "next/server";
import { credentialCatalog, HONEST_SCORE, CREDENTIAL_SLOTS, slotStatus } from "@/lib/credential-center";
import { RateLimiter } from "@/lib/ultimate-audit";
export const dynamic = "force-dynamic";
const limiter = new RateLimiter(60, 60_000);
function limited(req: Request) {
  const key = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  return !limiter.allow(`credentials:${key}`);
}
export function GET(req: Request) {
  if (limited(req)) return NextResponse.json({ok:false,error:"Rate limit exceeded. Try again in one minute."},{status:429,headers:{"Cache-Control":"no-store"}});
  const slots = credentialCatalog(process.env);
  return NextResponse.json({ ok:true, version:"1.5.0", checkedAt:new Date().toISOString(),
    connected:0, configuredNotVerified:slots.filter(s=>s.status==="configured_not_verified").length,
    notConnected:slots.filter(s=>s.status==="not_connected").length, slots, score:HONEST_SCORE,
    instruction:"Set exact env names in Vercel server environment or Secure Vault. Never paste secrets in chat, UI, GitHub or exports.",
    note:"Configured is not connected. Connected requires the listed validation test to pass with real provider evidence." },
    {headers:{"Cache-Control":"no-store"}});
}
export async function POST(req: Request) {
  if (limited(req)) return NextResponse.json({ok:false,error:"Rate limit exceeded. Try again in one minute."},{status:429,headers:{"Cache-Control":"no-store"}});
  let body: {id?:string} = {};
  try { body = await req.json(); } catch { return NextResponse.json({ok:false,error:"Send JSON with an integration id."},{status:400}); }
  const slot = CREDENTIAL_SLOTS.find(s=>s.id===body.id);
  if (!slot) return NextResponse.json({ok:false,error:"Unknown integration id."},{status:404});
  const s = slotStatus(process.env, slot);
  return NextResponse.json({ ok:true, id:slot.id, name:slot.name, status:s.status, missing:s.missing,
    validation:slot.validation, secretValuesExposed:false,
    message: s.status==="not_connected"
      ? `Not connected. Missing: ${s.missing.join(", ")}. Set them in Vercel server environment, redeploy, then run: ${slot.validation}.`
      : `Configured, not verified. Run the real validation before claiming connected: ${slot.validation}.` },
    {headers:{"Cache-Control":"no-store"}});
}
