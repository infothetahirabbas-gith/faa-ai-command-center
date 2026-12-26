# Security

Permission engine: module, action, branch, department, assigned-record, field, export, approval and AI-tool checks. AI never bypasses user permissions. Sensitive actions need approval. Secrets only in server environment, never frontend, logs, exports or audit. Headers: nosniff, frame deny, referrer policy, permissions policy. Production auth, MFA, session revocation and rate limiting activate with auth provider and database credentials.
