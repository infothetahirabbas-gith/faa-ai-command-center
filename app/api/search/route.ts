import { envelope, json } from "@/lib/server/envelope";
export const dynamic = "force-dynamic";
export function GET(request: Request) {
  const q = new URL(request.url).searchParams.get("q")?.trim() ?? "";
  if (!q) {
    return json(envelope({ resource: "search", data: { results: [] }, status: "validation_error",
      message: "Query parameter q is required." }), 422);
  }
  return json(envelope({
    resource: "search", data: { query: q, results: [] as unknown[],
      searchedTypes: ["employees","customers","leads","whatsapp","bookings","campaigns","reports","transactions","tasks"] },
    source: "Database search index", missingSources: ["PostgreSQL database (DATABASE_URL)"],
    message: "Data unavailable from the connected source. Search activates when the database connects. No records were invented.",
  }));
}
