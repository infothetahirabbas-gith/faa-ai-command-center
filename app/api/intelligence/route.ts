import { envelope, json } from "@/lib/server/envelope";
export const dynamic = "force-dynamic";
export function GET() {
  return json(envelope({
    resource: "intelligence",
    data: { method: ["Compare periods","Check marketing spend and lead volume","Check qualification and handover","Check sales acceptance and response times","Check quotations, follow-ups and lost reasons"],
      verifiedCauses: null, contributingFactors: null, possibleExplanations: null,
      missingInformation: ["Connected source systems", "PostgreSQL database (DATABASE_URL)"] },
    source: "Governed KPI layer", missingSources: ["Connected source systems", "PostgreSQL database (DATABASE_URL)"],
    message: "No finding is offered without verified records.",
  }));
}
