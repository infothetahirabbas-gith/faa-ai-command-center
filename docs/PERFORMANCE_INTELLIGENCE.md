# Employee Performance Intelligence v1.1
Daily End My Workday closing reports to CEO dashboard, AI verification
against entered evidence (no evidence = Unverified, never invented),
employee personal dashboard + AI coach, department KPI scoring,
Awards Month/3 Months/6 Months/Year department + company provisional
rankings with manager approval, fairness appeals, notifications,
10 performance agents, idempotent scheduling model.
Routes: /performance/ /closing-reports/ /awards/ /my-performance/
API: /api/performance/ . Prisma entities added. Central database and
server enforcement pending DATABASE_URL/AUTH_SECRET; browser-local
labelled honestly. No fake winners, scores or verification.

# First-run Super Admin setup
No account -> internal pages redirect /login/?setup=super-admin.
Tahir creates his own Super Admin login (name, email, username,
strong password, confirm). Password salted PBKDF2 hash, never
plaintext, never asked in chat. Recovery codes shown once with
copy/download warning. Creation starts session and turns password
protection ON automatically. Logout revokes session; internal pages
then redirect /login/. Wrong password throttled, 5 failures lock
15 minutes. Forgot password expiring token flow, change password in
Accounts, employee accounts created by Super Admin after setup.
Browser-local until server DB/auth credentials connect.

# Settings last
Settings is last in sidebar nav, mobile bottom More / Settings,
header Profile menu last item, homepage last quick card. Settings
page links password protection status, Super Admin, employee
accounts, change password, MFA/face, sessions, integrations,
Expand System and backup.
