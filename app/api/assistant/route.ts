import { envelope, json } from "@/lib/server/envelope";
import { assistantAnswer, AI_TOOLS } from "@/lib/server/ai-tools";
export const dynamic = "force-dynamic";
export function GET() {
  return json(envelope({
    resource: "assistant", status: "ok",
    data: { tools: AI_TOOLS, languages: ["English", "Roman Urdu", "Mixed"],
      note: "POST a command. The LLM never queries the database directly; governed tools only." },
    source: "AI tool registry", freshness: "Static registry",
    message: "Assistant tool layer is ready. Data sources are not connected yet.",
  }));
}
export async function POST(request: Request) {
  let body: { command?: unknown; previousModule?: unknown } = {};
  try { body = await request.json(); } catch { body = {}; }
  if (typeof body.command !== "string" || body.command.trim() === "") {
    return json(envelope({ resource: "assistant", data: { errors: { command: "command is required." } },
      status: "validation_error", message: "Send a command in English or Roman Urdu." }), 422);
  }
  const result = assistantAnswer(body.command, typeof body.previousModule === "string" ? body.previousModule : null);
  return json(envelope({ resource: "assistant", data: result,
    source: result.reportCard.source, freshness: result.reportCard.freshness,
    missingSources: result.reportCard.missingSources, message: result.answer }));
}
