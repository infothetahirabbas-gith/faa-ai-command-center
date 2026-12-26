# Admin setup guide

1. Provide a managed PostgreSQL DATABASE_URL and run migrations.
2. Set AUTH_SECRET and AUTH_URL, then confirm the user, role and branch list.
   Roles: ceo, admin, branch_manager, department_head, sales, calling,
   marketing, finance, hr, viewer. Enable MFA for CEO and admin first.
3. Confirm branch names, count, managers and targets. Sources disagree on
   count, so nothing is hardcoded.
4. Seed departments, services, lead sources and pipeline owners from owner
   approved lists only.
5. Connect integrations one at a time from docs/INTEGRATIONS.md and verify
   a recorded sync before trusting any number.
6. Keep this internal app noindex. Put production behind authenticated
   access before real customer, employee or finance data is loaded.
