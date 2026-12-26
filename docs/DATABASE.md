# Database

PostgreSQL, Prisma ORM. Schema: `prisma/schema.prisma`. Initial migration
SQL: `prisma/migrations/20261226000000_init/migration.sql`, pending
DATABASE_URL, review before applying.

Apply once credentials exist:
```bash
npx prisma migrate deploy
npx prisma generate
```

Entities cover branches, departments, users, employees, attendance,
integrations and sync logs, campaigns, customers, leads and activities,
calls, WhatsApp conversations and messages, quotations, bookings, payments,
expenses, commissions, suppliers, follow-ups, tasks, notifications,
automations and runs, report schedules, knowledge documents, internal
messages, AI conversations and action approvals, SLA policies and audit
logs. Unique constraints and indexes are defined for dedupe and reporting.
No seed data with real people is included. Branch names and count stay
configurable pending owner confirmation.
