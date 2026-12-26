# FAA AI Command Center, Expansion Guide

The system is expandable by the owner without code changes, and by
developers through governed extension points.

## Owner expansion, in the app
- Settings, Tools, Expand System: add a custom module (name, icon). It
  appears in navigation, dashboard counts, global search, reports and the
  access permission matrix automatically. Open it at /custom/?slug=...
- Add custom fields to any module: text, number, date, select, employee,
  branch or status. Fields render in that module create form.
- Every dropdown has presets plus Add new option. Custom options persist
  and are reused everywhere.
- Give Access: single module, single record, report or dashboard view, by
  Email (mailto draft) or WhatsApp (wa.me link), with expiry and revoke.
- Full system backup: Settings, Expand System, Export backup JSON.
  Import restores records, options, access grants, custom modules and
  fields. Secrets and WhatsApp tokens are never included.

## Integration slots
Meta Ads, Google Ads, WhatsApp Business Platform, telephony, CRM/database,
website forms, email, payment and LLM (Gemini) slots are listed in
Settings with exact server environment variable names. Set them in Vercel
server environment, never in chat, browser or repo. Until then every slot
honestly shows Not connected.

## Developer extension points
- lib/modules.ts: built-in module definitions.
- lib/local.ts: local working layer, options, employees, totals, remove.
- lib/access.ts: grants, permission matrix, invite links.
- lib/expand.ts: custom modules, fields, integration slots, backup.
- lib/server/gemini.ts: server-only Gemini analysis.
- lib/voice.ts: English and Roman Urdu voice command parser.
- app/api/*: REST envelope routes. app/api/whatsapp/webhook: WhatsApp.
- prisma/schema.prisma: production database model for DATABASE_URL phase.

## Rules that never change
No fake data, no invented figures, no simulated integrations, em dash 0,
noindex and robots disallow-all for this internal system, secrets only in
server environment variables or Secure Vault.
