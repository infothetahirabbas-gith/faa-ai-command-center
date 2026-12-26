// Shared API envelope. Every response states source, freshness and status so
// no surface can present missing data as a real figure.
export type Envelope<T> = {
  status: "ok" | "not_connected" | "unavailable" | "validation_error" | "forbidden";
  resource: string;
  data: T;
  total: number | null;
  source: string;
  freshness: string;
  lastSync: string;
  recordsAnalyzed: number | null;
  missingSources: string[];
  message: string;
  retrievedAt: string;
};
export function envelope<T>(partial: Partial<Envelope<T>> & { resource: string; data: T }): Envelope<T> {
  return {
    status: "not_connected", total: null, source: "Not connected",
    freshness: "No sync has run", lastSync: "Never", recordsAnalyzed: null,
    missingSources: ["PostgreSQL database (DATABASE_URL)"],
    message: "Data unavailable from the connected source.",
    retrievedAt: new Date().toISOString(), ...partial,
  };
}
export function json<T>(body: Envelope<T>, status = 200): Response {
  return Response.json(body, { status, headers: { "cache-control": "no-store" } });
}
export const databaseConfigured = (env: Record<string,string|undefined> = process.env) =>
  Boolean(env.DATABASE_URL?.trim());
