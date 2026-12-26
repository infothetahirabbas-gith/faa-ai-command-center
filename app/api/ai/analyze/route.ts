import { envelope, json } from "@/lib/server/envelope";
import { analyzeWithGemini, geminiStatus } from "@/lib/server/gemini";
export const dynamic = "force-dynamic";

// Simple in-memory rate limit, 10 analysis runs per minute per client.
const hits = new Map<string, number[]>();
function rateLimited(request: Request): boolean {
  const id = request.headers.get("x-forwarded-for") ?? "local";
  const now = Date.now();
  const recent = (hits.get(id) ?? []).filter((t) => now - t < 60000);
  recent.push(now); hits.set(id, recent);
  return recent.length > 10;
}
export async function GET() {
  const status = geminiStatus();
  return json(envelope({ resource: "ai-analyze", status: status.connected ? "ok" : "not_connected",
    data: status, source: status.connected ? "Google AI Studio (Gemini), server key configured" : "Not connected",
    message: status.connected ? "Gemini connected on the server. The key itself is never exposed."
      : "Gemini Not connected. Set GEMINI_API_KEY or GOOGLE_AI_STUDIO_API_KEY in Vercel server environment variables.",
    missingSources: status.connected ? [] : ["GEMINI_API_KEY / GOOGLE_AI_STUDIO_API_KEY"] }));
}
export async function POST(request: Request) {
  if (rateLimited(request)) {
    return json(envelope({ resource: "ai-analyze", status: "unavailable", data: { ok: false },
      message: "Rate limit: 10 analysis runs per minute. Thora wait karke dobara try karein." }), 429);
  }
  let body: { question?: unknown; summary?: unknown; model?: unknown };
  try { body = await request.json(); } catch {
    return json(envelope({ resource: "ai-analyze", status: "validation_error", data: { ok: false }, message: "Invalid JSON body." }), 400);
  }
  const question = typeof body.question === "string" ? body.question.trim().slice(0, 1000) : "";
  if (question.length < 3 || body.summary == null || JSON.stringify(body.summary).length > 20000) {
    return json(envelope({ resource: "ai-analyze", status: "validation_error", data: { ok: false },
      message: "Question aur governed summary required hain. Summary sirf aggregates ho, secrets kabhi nahi." }), 422);
  }
  const result = await analyzeWithGemini({ question, summary: body.summary, model: typeof body.model === "string" ? body.model : undefined });
  return json(envelope({ resource: "ai-analyze", status: result.ok ? "ok" : result.connected ? "unavailable" : "not_connected",
    data: result, source: result.connected ? "Google AI Studio (Gemini)" : "Not connected",
    message: result.ok ? "Gemini analysis complete over governed aggregates." : "Honest fallback: local analysis use karein.",
    missingSources: result.connected ? [] : ["GEMINI_API_KEY / GOOGLE_AI_STUDIO_API_KEY"] }));
}
