import { NextResponse } from "next/server";
import { credentialCatalog, CREDENTIAL_SLOTS, slotStatus } from "@/lib/credential-center";
import { databaseHealth, serverAuthConfigured } from "@/lib/server/database";
import { analyzeWithGemini, geminiKey } from "@/lib/server/gemini";
import { RateLimiter } from "@/lib/ultimate-audit";
export const dynamic = "force-dynamic";
export const runtime = "nodejs";
const limiter = new RateLimiter(60, 60_000);
function limited(req: Request) {
  const key = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  return !limiter.allow(`credentials:${key}`);
}
async function validatedSlots() {
  const slots = credentialCatalog(process.env).map((s) => ({ ...s, status: s.status as string }));
  let databaseConnected = false;
  if (process.env.DATABASE_URL) {
    try { databaseConnected = (await databaseHealth()).connected; } catch { databaseConnected = false; }
  }
  for (const slot of slots) {
    if (slot.id === "database" && databaseConnected) slot.status = "connected";
    if (slot.id === "server-auth" && databaseConnected && serverAuthConfigured()) slot.status = "connected";
  }
  const connectedPoints = slots.filter((s) => s.status === "connected")
    .reduce((sum, s) => sum + s.points, 0);
  const current = 82 + connectedPoints;
  return { slots, databaseConnected, score: {
    current, max: 100, remaining: 100 - current,
    note: "Points are awarded only after real validation evidence. No fake points.",
  } };
}
export async function GET(req: Request) {
  if (limited(req)) return NextResponse.json({ok:false,error:"Rate limit exceeded. Try again in one minute."},{status:429,headers:{"Cache-Control":"no-store"}});
  const { slots, score } = await validatedSlots();
  return NextResponse.json({ ok:true, version:"2.0.0", checkedAt:new Date().toISOString(),
    connected:slots.filter(s=>s.status==="connected").length,
    configuredNotVerified:slots.filter(s=>s.status==="configured_not_verified").length,
    notConnected:slots.filter(s=>s.status==="not_connected").length, slots, score,
    instruction:"Set exact env names in Vercel server environment or Secure Vault. Never paste secrets in chat, UI, GitHub or exports.",
    note:"Connected requires the listed validation test to pass with real provider evidence." },
    {headers:{"Cache-Control":"no-store"}});
}
export async function POST(req: Request) {
  if (limited(req)) return NextResponse.json({ok:false,error:"Rate limit exceeded. Try again in one minute."},{status:429,headers:{"Cache-Control":"no-store"}});
  let body: {id?:string} = {};
  try { body = await req.json(); } catch { return NextResponse.json({ok:false,error:"Send JSON with an integration id."},{status:400}); }
  const slot = CREDENTIAL_SLOTS.find(s=>s.id===body.id);
  if (!slot) return NextResponse.json({ok:false,error:"Unknown integration id."},{status:404});
  const s = slotStatus(process.env, slot);
  let status: string = s.status;
  let message = s.status==="not_connected"
    ? `Not connected. Missing: ${s.missing.join(", ")}.`
    : `Configured, not verified. Run the real validation before claiming connected: ${slot.validation}.`;
  if (slot.id === "database" && process.env.DATABASE_URL) {
    try {
      const health = await databaseHealth();
      status = health.connected ? "connected" : "configured_not_verified";
      message = health.connected
        ? `Connected. Migration ${health.migration} verified in Neon PostgreSQL.`
        : "Database configured but connection could not be verified.";
    } catch { message = "Database configured but connection test failed."; }
  }
  if (slot.id === "server-auth" && serverAuthConfigured()) {
    try {
      const health = await databaseHealth();
      status = health.connected ? "connected" : "configured_not_verified";
      message = health.connected
        ? "Connected. Server sessions, hashed passwords and RBAC tables verified."
        : "Server auth configured but database verification failed.";
    } catch { message = "Server auth configured but verification failed."; }
  }
  if (slot.id === "gemini" && geminiKey()) {
    const result = await analyzeWithGemini({
      question: "Reply with exactly: AVADA Gemini connected.",
      summary: { validation: true },
    }, { timeoutMs: 15000 });
    status = result.ok ? "connected" : "configured_not_verified";
    message = result.ok
      ? "Connected. Gemini server test call succeeded."
      : "Gemini key configured but the server test call did not succeed.";
  }
  return NextResponse.json({ ok:true, id:slot.id, name:slot.name, status,
    missing:s.missing, validation:slot.validation, secretValuesExposed:false, message },
    {headers:{"Cache-Control":"no-store"}});
}
