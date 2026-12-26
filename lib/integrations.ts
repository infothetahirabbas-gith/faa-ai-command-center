export type Integration = {
  id: string;
  name: string;
  purpose: string;
  envVars: string[];
  status: "not_connected" | "configured_not_verified" | "connected";
  lastSync: string;
  ownerMustProvide: string;
};

// Status is honest by construction: nothing is connected in Phase 1, and no
// integration may be shown as live until its credentials exist server side
// and a real sync has completed and been recorded.
export const INTEGRATIONS: Integration[] = [
  { id: "database", name: "PostgreSQL database", purpose: "System of record for leads, bookings, finance, employees and audit logs", envVars: ["DATABASE_URL"], status: "not_connected", lastSync: "Never", ownerMustProvide: "Managed PostgreSQL connection string" },
  { id: "auth", name: "Authentication and RBAC", purpose: "Secure sessions, MFA, role and branch scoped access", envVars: ["AUTH_SECRET", "AUTH_URL"], status: "not_connected", lastSync: "Never", ownerMustProvide: "Auth secret and confirmed user and role list" },
  { id: "meta", name: "Meta Ads", purpose: "Campaign, ad set and ad spend, reach, clicks and lead ads", envVars: ["META_ACCESS_TOKEN", "META_AD_ACCOUNT_ID", "META_APP_ID", "META_APP_SECRET"], status: "not_connected", lastSync: "Never", ownerMustProvide: "Meta app, ad account access and a long lived token" },
  { id: "google-ads", name: "Google Ads", purpose: "Search and display spend, clicks, conversions and cost per lead", envVars: ["GOOGLE_ADS_DEVELOPER_TOKEN", "GOOGLE_ADS_CLIENT_ID", "GOOGLE_ADS_CLIENT_SECRET", "GOOGLE_ADS_REFRESH_TOKEN", "GOOGLE_ADS_CUSTOMER_ID"], status: "not_connected", lastSync: "Never", ownerMustProvide: "Google Ads developer token and customer account access" },
  { id: "whatsapp", name: "WhatsApp Business Platform", purpose: "Official Business numbers, unified inbox, templates and delivery status", envVars: ["WHATSAPP_ACCESS_TOKEN", "WHATSAPP_PHONE_NUMBER_ID", "WHATSAPP_BUSINESS_ACCOUNT_ID", "WHATSAPP_VERIFY_TOKEN", "WHATSAPP_APP_SECRET"], status: "not_connected", lastSync: "Never", ownerMustProvide: "Verified WhatsApp Business numbers and Meta app credentials" },
  { id: "telephony", name: "Telephony provider", purpose: "Calling center attempts, duration, outcomes and recordings where permitted", envVars: ["TELEPHONY_PROVIDER", "TELEPHONY_API_KEY", "TELEPHONY_API_SECRET", "TELEPHONY_WEBHOOK_SECRET"], status: "not_connected", lastSync: "Never", ownerMustProvide: "Chosen telephony provider and API credentials" },
  { id: "llm", name: "LLM provider", purpose: "AI assistant reasoning over governed tools, never direct database access", envVars: ["LLM_PROVIDER", "LLM_API_KEY", "LLM_MODEL"], status: "not_connected", lastSync: "Never", ownerMustProvide: "LLM provider account and API key" },
  { id: "speech", name: "Speech services", purpose: "Server speech to text and text to speech beyond browser support", envVars: ["SPEECH_TO_TEXT_API_KEY", "TEXT_TO_SPEECH_API_KEY"], status: "not_connected", lastSync: "Never", ownerMustProvide: "Speech provider keys, if browser voice is not enough" },
  { id: "redis", name: "Redis and job queue", purpose: "Background syncs, scheduled reports, automation delays and SLA timers", envVars: ["REDIS_URL"], status: "not_connected", lastSync: "Never", ownerMustProvide: "Managed Redis connection string" },
  { id: "storage", name: "S3 compatible storage", purpose: "Documents, media, call recordings and report exports", envVars: ["S3_ENDPOINT", "S3_BUCKET", "S3_ACCESS_KEY_ID", "S3_SECRET_ACCESS_KEY", "S3_REGION"], status: "not_connected", lastSync: "Never", ownerMustProvide: "Storage bucket and scoped access keys" },
  { id: "website", name: "Website lead forms", purpose: "Inquiry forms from Fly Aviation Travel web properties into the CRM with source attribution", envVars: ["WEBSITE_WEBHOOK_SECRET", "WEBSITE_ALLOWED_ORIGINS"], status: "not_connected", lastSync: "Never", ownerMustProvide: "Form endpoints to wire, plus a shared webhook secret" },
];

/** Honest status from environment presence. Configured is not connected:
 *  only a completed, recorded sync may mark an integration connected. */
export function integrationStatus(env: Record<string, string | undefined>, integration: Integration): Integration["status"] {
  const present = integration.envVars.every((v) => Boolean(env[v]?.trim()));
  return present ? "configured_not_verified" : "not_connected";
}
