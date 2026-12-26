import { envelope, json, databaseConfigured } from "@/lib/server/envelope";
import { connectorStatuses } from "@/lib/server/connectors";
export const dynamic = "force-dynamic";
export function GET() {
  const connectors = connectorStatuses();
  return json(envelope({
    resource: "health", status: "ok",
    data: { app: "FAA AI Command Center", databaseConfigured: databaseConfigured(),
      integrations: connectors.map((c) => ({ id: c.id, status: c.status, lastSync: c.lastSync })) },
    source: "Application runtime", freshness: "Live process check",
    message: "Application is running. Business data sources are not connected yet.",
  }));
}
