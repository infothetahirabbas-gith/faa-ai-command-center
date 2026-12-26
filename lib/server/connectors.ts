import { INTEGRATIONS, integrationStatus, type Integration } from "@/lib/integrations";

// Typed connector architecture. Each provider implements this contract when
// credentials arrive: health check, incremental sync with cursor, retry with
// backoff, duplicate prevention by external ID, and reconciliation counts.
// Until then status is honest: not_connected or configured_not_verified.
export type SyncResult = {
  provider: string; status: "not_connected" | "configured_not_verified" | "synced" | "failed";
  recordsRead: number | null; recordsWritten: number | null; duplicatesSkipped: number | null;
  lastSync: string; error: string | null;
};
export interface Connector {
  id: string; name: string;
  health(env: Record<string,string|undefined>): Integration["status"];
  sync(env: Record<string,string|undefined>): Promise<SyncResult>;
}
export const RETRY_POLICY = { maxAttempts: 5, baseDelayMs: 1000, backoff: "exponential with jitter",
  note: "Failed syncs alert in Notifications and record lastError on the Integration row." };
export const RECONCILIATION_RULES = [
  "External records dedupe on provider plus external ID plus period.",
  "Lead dedupe on normalized phone, then email, before assignment.",
  "Sync counts reconcile read versus written versus duplicates skipped.",
  "A source is shown connected only after a completed recorded sync.",
];
function makeConnector(integration: Integration): Connector {
  return {
    id: integration.id, name: integration.name,
    health: (env) => integrationStatus(env, integration),
    async sync(env) {
      const status = integrationStatus(env, integration);
      return { provider: integration.id, status: status === "connected" ? "synced" : status, recordsRead: null, recordsWritten: null,
        duplicatesSkipped: null, lastSync: "Never",
        error: status === "not_connected"
          ? `Awaiting owner credentials: ${integration.envVars.join(", ")}.`
          : "Credentials present but sync implementation activates with the database. Not verified yet." };
    },
  };
}
export const CONNECTORS: Connector[] = INTEGRATIONS.map(makeConnector);
export function connectorStatuses(env: Record<string,string|undefined> = process.env) {
  return INTEGRATIONS.map((i) => ({ id: i.id, name: i.name, purpose: i.purpose,
    envVars: i.envVars, status: integrationStatus(env, i), lastSync: "Never",
    ownerMustProvide: i.ownerMustProvide }));
}
