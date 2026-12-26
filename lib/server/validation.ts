// Input validation for create endpoints. Validation runs even while the
// database is pending, so forms give real feedback today.
export const REQUIRED_FIELDS: Record<string, string[]> = {
  leads: ["fullName", "source"], customers: ["fullName"], employees: ["fullName"],
  bookings: ["service", "customerName"], finance: ["kind", "amount"],
  marketing: ["platform", "name"], calling: ["outcome"], whatsapp: ["phoneNumberId"],
  sales: ["customerName", "stage"], branches: ["name"], hr: ["employeeName", "date"],
  knowledge: ["title", "category"], communication: ["title", "body"],
  automation: ["name", "trigger"], notifications: ["title"], reports: ["reportType"],
  tasks: ["title"],
};
export function validateCreate(resource: string, body: unknown): { ok: boolean; errors: Record<string,string> } {
  const errors: Record<string,string> = {};
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { ok: false, errors: { body: "A JSON object is required." } };
  }
  const record = body as Record<string, unknown>;
  for (const field of REQUIRED_FIELDS[resource] ?? ["title"]) {
    const v = record[field];
    if (v === undefined || v === null || (typeof v === "string" && v.trim() === "")) {
      errors[field] = `${field} is required.`;
    }
  }
  if (resource === "finance" && record.amount !== undefined && typeof record.amount !== "number") {
    errors.amount = "amount must be a number.";
  }
  for (const [k, v] of Object.entries(record)) {
    if (/password|secret|token|api[_-]?key/i.test(k) && v) {
      errors[k] = "Secrets must never be sent to this API. Use environment variables.";
    }
  }
  return { ok: Object.keys(errors).length === 0, errors };
}
export function parsePagination(url: URL): { page: number; pageSize: number } {
  const page = Math.max(1, Number(url.searchParams.get("page") ?? 1) || 1);
  const pageSize = Math.min(100, Math.max(1, Number(url.searchParams.get("pageSize") ?? 25) || 25));
  return { page, pageSize };
}
