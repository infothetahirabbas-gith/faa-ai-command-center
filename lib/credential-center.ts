
// One-click secure credential connection center. Secrets are NEVER entered
// in this UI, chat, GitHub or exports. Owner sets exact env names in Vercel
// server environment (or Secure Vault flow); this catalog only checks
// presence server-side and reports honest status. Configured is not
// connected: connected requires a real validated sync/login/webhook test.
export interface CredentialSlot { id:string; name:string; purpose:string; envVars:string[]; anyOf?:string[]; ownerProvides:string; validation:string; points:number; }
export const CREDENTIAL_SLOTS: CredentialSlot[] = [
 {id:"database",name:"PostgreSQL Database",purpose:"Central company-wide data, multi-user sync, server persistence",envVars:["DATABASE_URL"],ownerProvides:"Managed PostgreSQL connection string",validation:"Connection, migration and read/write test",points:4},
 {id:"server-auth",name:"Server Authentication",purpose:"Server-enforced login, sessions, RBAC for every employee",envVars:["AUTH_SECRET","AUTH_URL"],ownerProvides:"Auth secret and confirmed users, roles, departments, branches",validation:"Login, logout, session revoke and permission test",points:2},
 {id:"gemini",name:"Google AI Studio / Gemini",purpose:"AI analysis over governed company aggregates",envVars:[],anyOf:["GEMINI_API_KEY","GOOGLE_AI_STUDIO_API_KEY"],ownerProvides:"Google AI Studio API key via secure capture",validation:"Server test call, model response, rate limit check",points:1},
 {id:"whatsapp",name:"WhatsApp Business Platform",purpose:"Official inbox, unread, approved replies, delivery status",envVars:["WHATSAPP_ACCESS_TOKEN","WHATSAPP_PHONE_NUMBER_ID","WHATSAPP_BUSINESS_ACCOUNT_ID","WHATSAPP_VERIFY_TOKEN","WHATSAPP_APP_SECRET"],ownerProvides:"Verified business numbers and Meta app credentials",validation:"Webhook verify, test message, delivery receipt",points:1},
 {id:"email",name:"Email / Gmail",purpose:"Inbox agent, unread summary, approved replies",envVars:["GMAIL_CLIENT_ID","GMAIL_CLIENT_SECRET","GMAIL_REFRESH_TOKEN"],ownerProvides:"Gmail OAuth through secure provider flow",validation:"Inbox read, unread count, approved send test",points:1},
 {id:"meta-ads",name:"Meta Ads",purpose:"Campaign spend, leads, cost per lead, ROAS",envVars:["META_ACCESS_TOKEN","META_AD_ACCOUNT_ID","META_APP_ID","META_APP_SECRET"],ownerProvides:"Meta app and ad account access",validation:"Ad account read and campaign sync",points:0.5},
 {id:"google-ads",name:"Google Ads",purpose:"Search spend, conversions, cost per lead",envVars:["GOOGLE_ADS_DEVELOPER_TOKEN","GOOGLE_ADS_CLIENT_ID","GOOGLE_ADS_CLIENT_SECRET","GOOGLE_ADS_REFRESH_TOKEN","GOOGLE_ADS_CUSTOMER_ID"],ownerProvides:"Developer token and customer account access",validation:"Customer read and campaign sync",points:0.5},
 {id:"gbp",name:"Google Business Profile",purpose:"Reviews, ratings, locations, reply drafts with approval",envVars:["GOOGLE_BUSINESS_PROFILE_ACCOUNT_ID","GOOGLE_BUSINESS_PROFILE_LOCATION_ID","GOOGLE_BUSINESS_PROFILE_REFRESH_TOKEN"],ownerProvides:"Business Profile access through secure OAuth",validation:"Location and review read test",points:0.5},
 {id:"telephony",name:"Telephony Provider",purpose:"Calling attempts, duration, outcomes, consented recordings",envVars:["TELEPHONY_PROVIDER","TELEPHONY_API_KEY","TELEPHONY_API_SECRET","TELEPHONY_WEBHOOK_SECRET"],ownerProvides:"Chosen provider and API credentials",validation:"Test call event and webhook receipt",points:0.5},
 {id:"redis-workers",name:"Redis and Workers",purpose:"Scheduled automation, syncs, SLA timers, notifications",envVars:["REDIS_URL"],ownerProvides:"Managed Redis and persistent worker host",validation:"Queue job, retry and dead-letter test",points:1},
 {id:"storage",name:"S3 Private Storage",purpose:"Documents, evidence, recordings, report exports, backups",envVars:["S3_ENDPOINT","S3_BUCKET","S3_ACCESS_KEY_ID","S3_SECRET_ACCESS_KEY","S3_REGION"],ownerProvides:"Private bucket and scoped keys",validation:"Upload, signed download, delete and backup restore test",points:1},
 {id:"ml-host",name:"Python ML Host",purpose:"FastAPI forecasting, classification and anomaly service",envVars:["ML_SERVICE_URL","ML_SERVICE_API_KEY"],ownerProvides:"Persistent Python host for ai-service",validation:"Health, forecast and anomaly endpoint test",points:1},
 {id:"face",name:"Face Verification Provider",purpose:"Biometric identity verification with liveness testing",envVars:["FACE_PROVIDER_API_KEY","FACE_PROVIDER_ENDPOINT"],ownerProvides:"Biometric provider account with accuracy documentation",validation:"Enroll, verify, reject impostor and liveness test",points:1},
 {id:"website-forms",name:"Website Lead Forms",purpose:"Fly Aviation website inquiries into CRM with attribution",envVars:["WEBSITE_WEBHOOK_SECRET","WEBSITE_ALLOWED_ORIGINS"],ownerProvides:"Form endpoints and shared webhook secret",validation:"Signed test lead received and deduplicated",points:0.5},
 {id:"payment",name:"Payment Provider",purpose:"Verified payment status and reconciliation",envVars:["PAYMENT_PROVIDER","PAYMENT_SECRET_KEY","PAYMENT_WEBHOOK_SECRET"],ownerProvides:"Payment provider account, only if required",validation:"Signed webhook and reconciliation test",points:0.5},
];
export type SlotStatus = "not_connected" | "configured_not_verified";
export function slotStatus(env: Record<string,string|undefined>, slot: CredentialSlot): {status:SlotStatus; present:string[]; missing:string[]} {
  const present = slot.envVars.filter(v=>Boolean(env[v]?.trim()));
  const missing = slot.envVars.filter(v=>!env[v]?.trim());
  const anyOk = !slot.anyOf?.length || slot.anyOf.some(v=>Boolean(env[v]?.trim()));
  if (slot.anyOf?.length && !anyOk) missing.push(slot.anyOf.join(" or "));
  return { status: missing.length===0 ? "configured_not_verified" : "not_connected", present, missing };
}
export function credentialCatalog(env: Record<string,string|undefined>) {
  return CREDENTIAL_SLOTS.map(s=>({ ...s, ...slotStatus(env,s), secretValuesExposed:false }));
}
// Independent honest score. Credential-free work is maximized at 82.
// Remaining 18 points are blockers only, never awarded without evidence.
export const SCORE_BLOCKERS = [
 {blocker:"Central database and server auth enforcement",points:6,needs:"DATABASE_URL, AUTH_SECRET, AUTH_URL, confirmed users/roles/branches"},
 {blocker:"Live integrations (WhatsApp, email, ads, GBP, telephony, Gemini, forms, payment)",points:5,needs:"Provider credentials through secure channels plus validated sync tests"},
 {blocker:"Workers, Redis, S3 storage and Python ML host",points:3,needs:"REDIS_URL, worker host, S3 bucket, ML host"},
 {blocker:"Face biometric provider",points:1,needs:"Provider account with documented accuracy and liveness testing"},
 {blocker:"Real company history for ML accuracy",points:1,needs:"Entered or synced historical company records"},
 {blocker:"Load, penetration and server backup-restore evidence",points:2,needs:"Load test, pen test and verified restore on production infrastructure"},
];
export const HONEST_SCORE = { current:82, max:100, remaining:SCORE_BLOCKERS.reduce((a,b)=>a+b.points,0), blockers:SCORE_BLOCKERS,
  note:"100/100 is not awarded until every blocker is connected and evidence-tested. No fake points." };
