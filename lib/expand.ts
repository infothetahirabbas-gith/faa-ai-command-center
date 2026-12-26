// Expandable architecture. Custom modules and fields are owner-created in
// this browser and immediately join nav, dashboard, search, reports and
// access. Server persistence arrives with DATABASE_URL.
export const CUSTOM_MODULES_KEY = "faa-custom-modules-v1";
export const CUSTOM_FIELDS_KEY = "faa-custom-fields-v1";
export type CustomFieldType = "text" | "number" | "date" | "select" | "employee" | "branch" | "status";
export type CustomField = { id: string; module: string; label: string; type: CustomFieldType; options: string[] };
export type CustomModule = { slug: string; name: string; icon: string; fields: CustomField[]; createdAt: string };
export const MODULE_ICONS = ["Grid", "Users", "Phone", "Message", "Chart", "Calendar", "Wallet", "Shield", "Star", "Briefcase"];
export function slugify(name: string): string {
  return "custom-" + name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40);
}
export function createCustomModule(input: { name: string; icon: string }, existing: CustomModule[], now: string):
  { module: CustomModule | null; error: string } {
  if (input.name.trim().length < 2) return { module: null, error: "Module name likhein." };
  const slug = slugify(input.name);
  if (existing.some((m) => m.slug === slug)) return { module: null, error: "Is naam ka custom module pehle se hai." };
  return { module: { slug, name: input.name.trim(), icon: MODULE_ICONS.includes(input.icon) ? input.icon : "Grid", fields: [], createdAt: now }, error: "" };
}
export function addCustomField(fields: CustomField[], input: { module: string; label: string; type: CustomFieldType; options?: string }, id: string):
  { fields: CustomField[]; error: string } {
  if (input.label.trim().length < 2) return { fields, error: "Field label likhein." };
  if (fields.some((f) => f.module === input.module && f.label.toLowerCase() === input.label.trim().toLowerCase())) {
    return { fields, error: "Ye field is module mein pehle se hai." };
  }
  const options = (input.options ?? "").split(",").map((o) => o.trim()).filter(Boolean);
  return { fields: [...fields, { id, module: input.module, label: input.label.trim(), type: input.type, options }], error: "" };
}
export const INTEGRATION_SLOTS = [
  { id: "meta-ads", name: "Meta Ads", env: ["META_ACCESS_TOKEN", "META_AD_ACCOUNT_ID"] },
  { id: "google-ads", name: "Google Ads", env: ["GOOGLE_ADS_DEVELOPER_TOKEN", "GOOGLE_ADS_CUSTOMER_ID"] },
  { id: "whatsapp", name: "WhatsApp Business Platform", env: ["WHATSAPP_ACCESS_TOKEN", "WHATSAPP_PHONE_NUMBER_ID", "WHATSAPP_BUSINESS_ACCOUNT_ID", "WHATSAPP_VERIFY_TOKEN"] },
  { id: "telephony", name: "Telephony / Calling", env: ["TELEPHONY_PROVIDER", "TELEPHONY_API_KEY"] },
  { id: "crm", name: "CRM / Database", env: ["DATABASE_URL"] },
  { id: "website-forms", name: "Website Lead Forms", env: ["WEBSITE_FORM_WEBHOOK_SECRET"] },
  { id: "email", name: "Email Provider", env: ["EMAIL_PROVIDER_API_KEY", "EMAIL_FROM"] },
  { id: "payment", name: "Payment Gateway", env: ["PAYMENT_PROVIDER", "PAYMENT_SECRET_KEY"] },
  { id: "llm", name: "LLM, Google AI Studio Gemini", env: ["GEMINI_API_KEY", "GOOGLE_AI_STUDIO_API_KEY"] },
];
export function buildBackup(parts: Record<string, unknown>): Record<string, unknown> {
  const { whatsappConnection: _w, accessToken: _a, verifyToken: _v, ...safe } = parts as Record<string, unknown>;
  return { app: "FAA AI Command Center", version: 1, exportedAt: new Date().toISOString(),
    note: "Full system backup. Secrets and WhatsApp tokens are never included.", ...safe };
}
