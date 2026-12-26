import { envelope, json, databaseConfigured } from "./envelope";
import { validateCreate, parsePagination } from "./validation";
import { makeAuditEntry } from "./audit";

// Service layer between route handlers and the future database. With no
// DATABASE_URL every read is an honest not-connected envelope and every
// write validates, then explains persistence is pending. Nothing is faked.
export const RESOURCES: Record<string, { label: string; source: string; missing: string[] }> = {
  leads: { label: "Leads", source: "CRM database", missing: ["PostgreSQL database (DATABASE_URL)", "Lead source integrations"] },
  customers: { label: "Customers", source: "CRM database", missing: ["PostgreSQL database (DATABASE_URL)"] },
  employees: { label: "Employees", source: "Employee records", missing: ["PostgreSQL database (DATABASE_URL)", "Employee seed list"] },
  bookings: { label: "Bookings", source: "Bookings database", missing: ["PostgreSQL database (DATABASE_URL)"] },
  finance: { label: "Finance", source: "Finance records", missing: ["PostgreSQL database (DATABASE_URL)"] },
  marketing: { label: "Marketing", source: "Meta Ads and Google Ads", missing: ["Meta Ads credentials", "Google Ads credentials", "PostgreSQL database (DATABASE_URL)"] },
  calling: { label: "Calling", source: "Telephony provider", missing: ["Telephony provider credentials", "PostgreSQL database (DATABASE_URL)"] },
  whatsapp: { label: "WhatsApp conversations", source: "WhatsApp Business Platform", missing: ["WhatsApp Business credentials", "PostgreSQL database (DATABASE_URL)"] },
  sales: { label: "Sales opportunities", source: "CRM database", missing: ["PostgreSQL database (DATABASE_URL)"] },
  branches: { label: "Branches", source: "Owner configuration", missing: ["Confirmed branch names and count", "PostgreSQL database (DATABASE_URL)"] },
  hr: { label: "HR and attendance", source: "HR records", missing: ["PostgreSQL database (DATABASE_URL)", "Attendance source"] },
  knowledge: { label: "Knowledge documents", source: "S3 compatible storage", missing: ["S3 storage credentials", "PostgreSQL database (DATABASE_URL)"] },
  communication: { label: "Internal messages", source: "Database", missing: ["PostgreSQL database (DATABASE_URL)", "Authentication"] },
  automation: { label: "Automations", source: "Redis job queue", missing: ["Redis (REDIS_URL)", "PostgreSQL database (DATABASE_URL)"] },
  notifications: { label: "Notifications", source: "Database", missing: ["PostgreSQL database (DATABASE_URL)"] },
  reports: { label: "Reports", source: "Governed KPI layer", missing: ["Connected source systems", "PostgreSQL database (DATABASE_URL)"] },
  audit: { label: "Audit logs", source: "Database audit log", missing: ["PostgreSQL database (DATABASE_URL)"] },
  tasks: { label: "Tasks", source: "Database", missing: ["PostgreSQL database (DATABASE_URL)"] },
};
export function listResource(resource: string, request: Request): Response {
  const def = RESOURCES[resource];
  const { page, pageSize } = parsePagination(new URL(request.url));
  return json(envelope({
    resource, data: [] as unknown[],
    source: def?.source ?? "Not connected",
    missingSources: def?.missing ?? ["PostgreSQL database (DATABASE_URL)"],
    message: databaseConfigured()
      ? "Database is configured but query layer activation is pending migration. No records are shown rather than risk wrong figures."
      : `Data unavailable from the connected source. ${def?.label ?? resource} will list here after connection and sync. Page ${page}, page size ${pageSize}.`,
  }));
}
export async function createResource(resource: string, request: Request): Promise<Response> {
  let body: unknown = null;
  try { body = await request.json(); } catch { body = null; }
  const { ok, errors } = validateCreate(resource, body);
  if (!ok) {
    return json(envelope({ resource, data: { errors }, status: "validation_error",
      message: "Validation failed. Fix the fields and try again." }), 422);
  }
  const audit = makeAuditEntry({ action: `${resource}.create`, entity: resource, result: "blocked_not_connected" });
  return json(envelope({
    resource, data: { accepted: false, persisted: false, auditPreview: audit },
    message: "Input is valid, but persistence awaits the database connection. Nothing was saved and no record was created. Connect DATABASE_URL, run migrations, then retry.",
  }), 503);
}
export function collectionHandlers(resource: string) {
  return {
    GET: (request: Request) => listResource(resource, request),
    POST: (request: Request) => createResource(resource, request),
  };
}
