import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { SESSION_COOKIE, createCentralRecord, databaseReadWriteTest,
  deleteCentralRecord, listCentralRecords, updateCentralRecord,
  userFromSessionToken } from "@/lib/server/database";
export const dynamic = "force-dynamic";
export const runtime = "nodejs";
const noStore = { "Cache-Control": "no-store" };
async function requireUser() {
  try { return await userFromSessionToken((await cookies()).get(SESSION_COOKIE)?.value); }
  catch { return null; }
}
const unauthorized = () => NextResponse.json(
  { ok: false, error: "Secure login required." }, { status: 401, headers: noStore });

export async function GET(req: Request) {
  const user = await requireUser(); if (!user) return unauthorized();
  const url = new URL(req.url);
  const moduleName = url.searchParams.get("module")?.trim();
  if (!moduleName) return NextResponse.json({ ok: false, error: "Module is required." },
    { status: 400, headers: noStore });
  const records = await listCentralRecords(moduleName, Number(url.searchParams.get("limit") ?? 200));
  return NextResponse.json({ ok: true, source: "Neon PostgreSQL", records }, { headers: noStore });
}
export async function POST(req: Request) {
  const user = await requireUser(); if (!user) return unauthorized();
  const body = await req.json().catch(() => null) as
    { module?: string; data?: unknown; healthTest?: boolean } | null;
  if (body?.healthTest) {
    const result = await databaseReadWriteTest(user);
    return NextResponse.json({ ok: result.created && result.read && result.deleted,
      source: "Neon PostgreSQL", result }, { headers: noStore });
  }
  if (!body?.module?.trim() || body.data === undefined)
    return NextResponse.json({ ok: false, error: "Module and data are required." },
      { status: 400, headers: noStore });
  const record = await createCentralRecord(user, body.module.trim(), body.data);
  return NextResponse.json({ ok: true, source: "Neon PostgreSQL", record },
    { status: 201, headers: noStore });
}
export async function PUT(req: Request) {
  const user = await requireUser(); if (!user) return unauthorized();
  const body = await req.json().catch(() => null) as { id?: string; data?: unknown } | null;
  if (!body?.id || body.data === undefined)
    return NextResponse.json({ ok: false, error: "Record id and data are required." },
      { status: 400, headers: noStore });
  const record = await updateCentralRecord(user, body.id, body.data);
  return record
    ? NextResponse.json({ ok: true, record }, { headers: noStore })
    : NextResponse.json({ ok: false, error: "Record not found." }, { status: 404, headers: noStore });
}
export async function DELETE(req: Request) {
  const user = await requireUser(); if (!user) return unauthorized();
  const id = new URL(req.url).searchParams.get("id");
  if (!id) return NextResponse.json({ ok: false, error: "Record id is required." },
    { status: 400, headers: noStore });
  const deleted = await deleteCentralRecord(user, id);
  return NextResponse.json({ ok: deleted, deleted }, { status: deleted ? 200 : 404, headers: noStore });
}
