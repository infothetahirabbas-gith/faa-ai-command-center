import { envelope, json } from "@/lib/server/envelope";
import { connectorStatuses, RETRY_POLICY, RECONCILIATION_RULES } from "@/lib/server/connectors";
export const dynamic = "force-dynamic";
export function GET() {
  return json(envelope({
    resource: "integrations", status: "ok",
    data: { integrations: connectorStatuses(), retryPolicy: RETRY_POLICY, reconciliationRules: RECONCILIATION_RULES },
    source: "Server environment presence check", freshness: "Checked at request time",
    message: "Configured is not connected. Connected requires a completed recorded sync.",
  }));
}
