# Module 28: Enterprise Authentication, Face Verification, Zero-Trust

Status 26 Dec 2026, v1.0.0. Honest split: credential-free parts are live and
tested; server enforcement is Blocked on credentials, never claimed.

## Live now (browser-local vault)
- /login/ premium login: email/username, password show/hide, remember
  device, forgot password, face option, TOTP two-factor, loading and
  generic secure errors (no account enumeration), mobile responsive.
- /accounts/ admin account creation: name, employee ID, email, username,
  department, designation, role (13 roles), manager, status, MFA/face
  requirements; invite link 72h expiry, activate, suspend, deactivate,
  force password change, unlock, revoke sessions. No public registration.
- Passwords: salted PBKDF2-SHA256 (120k iterations, WebCrypto), strength
  validation, history check on reset, progressive throttling, lockout
  after 5 failures for 15 minutes. Plaintext never stored or emailed.
- MFA: TOTP secret + otpauth URI for authenticator apps, verification with
  clock drift, hashed backup codes. Passkey/WebAuthn availability detected;
  registration needs server auth.
- Face: explicit biometric consent gate, camera enrollment preview,
  liveness challenge UI, hashed template placeholder only, raw image never
  stored or exported, revoke/delete, alternative password + MFA.
  Face provider NOT connected: detection is not identity verification and
  face login is never claimed operational.
- Zero-trust model: role areas for CEO, Super Admin, Administrator, GM,
  Department Head, Team Leader, Employee, Finance, Marketing, Sales,
  Support, Security Administrator, Viewer; checks identity, account
  status, session validity/expiry, role permission per request.
- /login-security/ dashboard from real local records: employees, active,
  suspended, failed/successful logins, face success/failure, MFA, active
  sessions, unrecognised devices, locked accounts, incidents; session and
  device revoke; suspicious-login signals for the Cybersecurity Guardian.
- Password recovery: expiring 1h token (hash stored), identity check,
  strong new password, history check, all sessions revoked, audit event.
  Email delivery pending email provider; local token shown only in this
  browser workspace and labelled as such.
- Auth gate: Settings/Accounts toggle, default OFF so the owner is never
  locked out; requires an active CEO/Super Admin account before enabling;
  when ON, internal pages redirect to /login/ in this browser.

## Server phase spec (Blocked: DATABASE_URL, AUTH_SECRET, AUTH_URL)
- Argon2id password hashing, breached-password screening.
- HTTP-only Secure SameSite session cookies, rotation, CSRF tokens.
- Server-side authorization on every API and page, branch/department/
  record/field permissions, MFA/passkey/WebAuthn registration, verified
  email/WhatsApp invitations, login history with IP and location,
  edge rate limiting, account recovery by email.
- Face verification provider with documented accuracy and presentation
  attack testing, encrypted biometric templates, retention/deletion policy,
  Pakistani privacy compliance review. Alternative auth always available.

## Tests
tests/auth28.test.ts: hashing/salt/verify, strength, lockout/throttle,
token hash/expiry, TOTP, backup codes hashed, face consent gate, role
areas, zero-trust denials, duplicate validation, stats/suspicious signals,
E2E local journey create to login to revoke. Suite total 139/139.
