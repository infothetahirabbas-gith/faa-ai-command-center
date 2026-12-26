# FAA AI Command Center

Fly Aviation Travel, AI Business Operating System (FAA AI OS). Version 0.2.0:
23 modules as real routes, executive dashboard, AI Personal Assistant,
backend API architecture and integration interfaces, with honest Not
connected states until integrations and credentials are provided.
See DEVELOPMENT_STATUS.md for implemented, partial and pending, plainly.

The CEO asks the AI instead of navigating ten dashboards. English and Roman
Urdu, voice or text. The assistant answers only from connected records through
governed tools. It never invents a number: with nothing connected it says data
is unavailable from the connected source and names the missing integration.

## Honest data rule

- No fake dashboard numbers. Illustrative figures never appear as performance.
- No dummy integration is presented as live. No simulated WhatsApp sync.
- Empty states read Not connected or Data unavailable, with a data freshness
  indicator per module.
- No real customer, employee or finance data in this public repository or site.
- Authentication and RBAC are scaffolded in code and labelled pending database
  credentials. This is not production authentication yet.
- Internal application: robots disallows indexing and no sitemap is published.

## Stack

Next.js, React, TypeScript, Tailwind CSS. Prisma schema for PostgreSQL in
`prisma/schema.prisma`. Planned services per PRD: Node API layer, Redis and
BullMQ jobs, S3 compatible storage, LLM abstraction, speech to text and text
to speech, WebSockets or SSE for live updates.

## Run locally

```bash
npm install
npm run dev
npm test
npm run build
```

## Architecture

- `app/page.tsx`: CEO Executive Dashboard with KPI cards and global filters
  (date range, branch, department, employee, service, source, campaign, status).
- `app/assistant/page.tsx`: AI Personal Assistant with microphone control,
  waveform, listening, thinking and speaking states, live transcription via
  browser SpeechRecognition where supported with an honest unsupported state,
  text input, speechSynthesis voice output with stop control, conversation
  history with follow-up context, quick commands and report cards.
- `app/[module]/page.tsx`: Marketing Intelligence, Lead Management, Calling
  Center, WhatsApp Command Center, Sales, Customers, Bookings and Operations,
  Finance, Employees and HR, Branches, Reports and Analytics (23 report types),
  Automation Builder, Notifications, Settings and Integrations.
- `lib/kpi.ts`: one governed KPI definitions layer shared by dashboard,
  reports and the AI assistant. Missing inputs return null, rendered as Data
  unavailable, never zero.
- `lib/intent.ts`: local English and Roman Urdu intent parser mapping commands
  to module reports and naming the missing integration.
- `lib/integrations.ts`: actual connection status and last sync per integration.
- `lib/auth.ts`: RBAC permission model scaffold, branch scoping rule.
- `prisma/schema.prisma`: branches, departments, users, employees, integrations,
  campaigns, customers, leads, calls, WhatsApp conversations and messages,
  quotations, bookings, payments, expenses, tasks, notifications, automations,
  report schedules and audit logs.
- `app/api/`: REST route handlers, 18 collections plus health, integrations,
  assistant, search, intelligence and security. One honest envelope.
- `lib/server/`: services, validation, connectors, AI tools, events, audit.
- `components/ModuleWorkspace.tsx`: search, records, validated local drafts
  labelled local data, live API status check for every module.
- `docs/`: architecture, API, database, admin setup, integrations, deployment.
- `tests/`: KPI, API, AI tool, authorization, events, intent and the 13
  workflow scenarios. Synthetic fixtures verify logic only.

AI safety boundary: the AI never queries the production database directly. It
will call a controlled tool layer with schemas, RBAC, branch scoping and audit
logging. Action approvals: low risk may automate, medium needs confirmation,
high needs explicit CEO approval. Voice is never sole authentication.

## Roadmap, phases 1 to 9

1. Phase 1, core shell and AI architecture: dashboard, assistant interface,
   modules, KPI layer, Prisma schema, honest empty states. This release.
2. Phase 2, database, auth and RBAC live: PostgreSQL, secure sessions, MFA,
   branch scoping, audit log, employee and branch configuration.
3. Phase 3, CRM core: leads, customers, sales pipeline, quotations, bookings.
4. Phase 4, marketing integrations: Meta Ads and Google Ads sync, campaign
   reporting joined to lead quality and bookings.
5. Phase 5, WhatsApp Command Center: official Business numbers, unified inbox,
   assignment, templates, human approved AI suggestions.
6. Phase 6, calling center: telephony integration, outcomes, follow-ups,
   transcription only where legally permitted.
7. Phase 7, finance and HR: collections, receivables, supplier payments,
   profitability, targets and performance with context.
8. Phase 8, automation and reporting: workflow builder, SLA engine, scheduled
   reports, exports, notifications.
9. Phase 9, decision intelligence: forecasting and recommendations over
   governed data, knowledge brain and AI memory with strict permissions.

Phases 2 to 9 are not done and are not claimed as done.

## Integration checklist: exactly what the owner must provide

Set values in Vercel project environment variables and a local `.env.local`.
Names are in `.env.example`. Never commit real secret values.

- PostgreSQL: `DATABASE_URL` from a managed provider.
- Auth: `AUTH_SECRET`, `AUTH_URL`, plus the confirmed user, role and branch list.
- Branch configuration: confirmed branch names and count, managers, targets.
  Branch count is configurable because sources disagree; nothing is hardcoded.
- Meta Ads: `META_ACCESS_TOKEN`, `META_AD_ACCOUNT_ID`, `META_APP_ID`,
  `META_APP_SECRET`, with ad account access granted.
- Google Ads: `GOOGLE_ADS_DEVELOPER_TOKEN`, `GOOGLE_ADS_CLIENT_ID`,
  `GOOGLE_ADS_CLIENT_SECRET`, `GOOGLE_ADS_REFRESH_TOKEN`,
  `GOOGLE_ADS_CUSTOMER_ID`.
- WhatsApp Business Platform: verified Business numbers plus
  `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`,
  `WHATSAPP_BUSINESS_ACCOUNT_ID`, `WHATSAPP_VERIFY_TOKEN`, `WHATSAPP_APP_SECRET`.
- Telephony: chosen provider plus `TELEPHONY_PROVIDER`, `TELEPHONY_API_KEY`,
  `TELEPHONY_API_SECRET`, `TELEPHONY_WEBHOOK_SECRET`.
- LLM: `LLM_PROVIDER`, `LLM_API_KEY`, `LLM_MODEL`.
- Speech, if browser voice is not enough: `SPEECH_TO_TEXT_API_KEY`,
  `TEXT_TO_SPEECH_API_KEY`.
- Redis: `REDIS_URL` for jobs, schedules and automation delays.
- Storage: `S3_ENDPOINT`, `S3_BUCKET`, `S3_ACCESS_KEY_ID`,
  `S3_SECRET_ACCESS_KEY`, `S3_REGION`.
- Seed data decisions: employee list, services, lead sources, pipeline owners.
  Real customer and finance data goes in the database only, never in git.

## Deployment

GitHub repository `faa-ai-command-center`, Vercel project
`faa-ai-command-center`, production branch `main`, auto-deploy on push once the
repository is connected in Vercel.
