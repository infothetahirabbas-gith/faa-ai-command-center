// Central event types (PRD section 31.4). Events are idempotent and
// traceable; reporting uses committed records, never frontend events.
export const EVENT_TYPES = [
  "lead.created","lead.assigned","lead.qualified","lead.transferred",
  "call.started","call.completed","whatsapp.message.received","whatsapp.message.sent",
  "conversation.assigned","followup.overdue","quotation.created","booking.confirmed",
  "payment.received","employee.task.completed","integration.sync.completed",
  "integration.sync.failed","ai.action.proposed","ai.action.approved","ai.action.executed",
] as const;
export type EventType = (typeof EVENT_TYPES)[number];
export type DomainEvent = {
  type: EventType; entityId: string; occurredAt: string;
  idempotencyKey: string; source: string; payload?: Record<string, unknown>;
};
/** Deterministic idempotency key: same event, entity and source dedupe. */
export function idempotencyKey(type: string, entityId: string, source: string): string {
  let hash = 5381; const input = `${type}:${entityId}:${source}`;
  for (let i = 0; i < input.length; i++) hash = ((hash << 5) + hash + input.charCodeAt(i)) >>> 0;
  return `${type}:${hash.toString(16)}`;
}
export class EventDedupe {
  private seen = new Set<string>();
  /** Returns true the first time a key is seen, false for duplicates. */
  accept(key: string): boolean {
    if (this.seen.has(key)) return false;
    this.seen.add(key); return true;
  }
  get size() { return this.seen.size; }
}
export function makeEvent(type: EventType, entityId: string, source: string, payload?: Record<string, unknown>): DomainEvent {
  return { type, entityId, source, payload, occurredAt: new Date().toISOString(),
    idempotencyKey: idempotencyKey(type, entityId, source) };
}
