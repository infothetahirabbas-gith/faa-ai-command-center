import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { SESSION_COOKIE, databaseHealth, loginOrCreateFirst,
  revokeSession, serverAuthConfigured, userFromSessionToken } from "@/lib/server/database";
export const dynamic = "force-dynamic";
export const runtime = "nodejs";
const noStore = { "Cache-Control": "no-store" };

export async function GET() {
  const configured = serverAuthConfigured();
  let database = { configured: Boolean(process.env.DATABASE_URL), connected: false,
    migration: null as string | null, users: null as number | null };
  let user = null;
  if (database.configured) {
    try {
      database = await databaseHealth();
      user = await userFromSessionToken((await cookies()).get(SESSION_COOKIE)?.value);
    } catch { database.connected = false; }
  }
  return NextResponse.json({
    status: database.connected && configured ? "ok" : "not_connected",
    resource: "auth", total: database.users, source: "Neon PostgreSQL",
    freshness: database.connected ? "Live database check" : "Not connected",
    lastSync: database.connected ? new Date().toISOString() : "Never",
    recordsAnalyzed: database.users,
    missingSources: configured ? [] : ["DATABASE_URL", "AUTH_SECRET", "AUTH_URL"],
    message: database.connected && configured
      ? "Server authentication and central database are connected."
      : "Server authentication is not fully configured.",
    retrievedAt: new Date().toISOString(),
    data: { version: "2.0.0", module: 28, serverAuthConfigured: configured,
      databaseConnected: database.connected, migration: database.migration,
      authenticated: Boolean(user), user, faceProvider: "not_connected",
      missing: configured ? [] : ["DATABASE_URL", "AUTH_SECRET", "AUTH_URL"] },
  }, { headers: noStore });
}

export async function POST(req: Request) {
  if (!serverAuthConfigured())
    return NextResponse.json({ ok: false, configured: false,
      error: "Server authentication is not configured." }, { status: 503, headers: noStore });
  let body: { identifier?: string; password?: string } = {};
  try { body = await req.json(); } catch {
    return NextResponse.json({ ok: false, error: "Invalid request." }, { status: 400, headers: noStore });
  }
  try {
    const result = await loginOrCreateFirst(String(body.identifier ?? ""),
      String(body.password ?? ""), req.headers.get("user-agent"));
    if (!result.ok)
      return NextResponse.json({ ok: false, configured: true, error: result.error },
        { status: 401, headers: noStore });
    const response = NextResponse.json({ ok: true, configured: true,
      created: result.created, user: result.user }, { headers: noStore });
    response.cookies.set(SESSION_COOKIE, result.token, {
      httpOnly: true, secure: true, sameSite: "lax", path: "/",
      maxAge: 30 * 86400,
    });
    return response;
  } catch {
    return NextResponse.json({ ok: false, configured: true,
      error: "Secure login is temporarily unavailable. Please try again." },
      { status: 503, headers: noStore });
  }
}

export async function DELETE() {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  let revoked = false;
  try { revoked = await revokeSession(token); } catch { revoked = false; }
  const response = NextResponse.json({ ok: true, revoked }, { headers: noStore });
  response.cookies.set(SESSION_COOKIE, "", {
    httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 0,
  });
  return response;
}
