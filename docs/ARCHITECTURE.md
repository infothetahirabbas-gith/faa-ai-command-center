# Architecture

FAA AI Command Center, Fly Aviation Travel AI Business Operating System.
PRD 2.0 is WHAT, Master Development Prompt is HOW.

## Layers
- Frontend: Next.js, React, TypeScript, Tailwind CSS. 23 modules, dark and
  light, responsive, assistant accessible from every screen.
- Backend: structured Next.js route handlers under `app/api/`, service layer
  in `lib/server/services.ts`, governed KPI layer in `lib/kpi.ts` shared by
  dashboard, reports and AI tools.
- AI: intent parser in `lib/intent.ts` (English, Roman Urdu, mixed), tool
  registry in `lib/server/ai-tools.ts` with strict arguments, permissions and
  approval levels. The LLM never queries the database directly.
- Data: PostgreSQL via Prisma (`prisma/schema.prisma`, migration SQL in
  `prisma/migrations/`), Redis and BullMQ for jobs, S3 compatible storage.
- Events: `lib/server/events.ts`, idempotent keys, dedupe, traceability.
- Audit: `lib/server/audit.ts`, secret redaction, approval results.
- Connectors: `lib/server/connectors.ts`, typed health and sync contract,
  retry policy, reconciliation rules. Configured is not connected; connected
  requires a completed recorded sync.

## Honest state
No credentials are connected yet. APIs return source, freshness, last sync
and missing sources with every response. Local workspace drafts in module
pages are browser only and labelled local data, never company data.
