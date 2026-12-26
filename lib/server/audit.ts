// Audit model. Every AI query, action, approval and sync will write one of
// these once the database connects. Secrets are redacted before logging.
export type AuditEntry = {
  actorId: string | null; actorRole: string; action: string;
  entity: string | null; entityId: string | null;
  command: string | null; interpretation: string | null;
  approvalLevel: "low" | "medium" | "high" | null;
  result: "proposed" | "approved" | "executed" | "failed" | "blocked_not_connected";
  createdAt: string; metadata: Record<string, unknown>;
};
const SECRET_KEY = /password|secret|token|api[_-]?key|authorization/i;
export function redact(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(redact);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value as Record<string,unknown>).map(
      ([k, v]) => [k, SECRET_KEY.test(k) ? "[redacted]" : redact(v)]));
  }
  return value;
}
export function makeAuditEntry(partial: Partial<AuditEntry> & { action: string }): AuditEntry {
  return {
    actorId: null, actorRole: "viewer", entity: null, entityId: null,
    command: null, interpretation: null, approvalLevel: null,
    result: "blocked_not_connected", createdAt: new Date().toISOString(),
    ...partial,
    metadata: redact(partial.metadata ?? {}) as Record<string, unknown>,
  };
}
