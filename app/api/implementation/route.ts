import { NextResponse } from "next/server";
import { AUDIT_VERSION, AGENTS, CONTROLS_SCAN, PRODUCTION_READINESS, RateLimiter, inventory, verifiedCompletion } from "@/lib/ultimate-audit";
export const dynamic = "force-dynamic";
const limiter = new RateLimiter(120, 60_000);
export function GET(request: Request) {
  const ip = request.headers.get("x-forwarded-for") || "local";
  if (!limiter.allow(ip)) return NextResponse.json({ ok: false, error: "Rate limit exceeded. Try again shortly." }, { status: 429 });
  const status = new URL(request.url).searchParams.get("status");
  return NextResponse.json({
    ok: true, version: AUDIT_VERSION, generatedAt: new Date().toISOString(),
    completion: verifiedCompletion(), controls: CONTROLS_SCAN, agents: AGENTS,
    productionReadiness: PRODUCTION_READINESS,
    items: inventory().filter((i) => !status || i.status === status),
    database: process.env.DATABASE_URL ? "configured" : "not_connected",
    note: "Statuses are evidence-based. Partial and blocked modules are never counted as complete.",
  });
}
