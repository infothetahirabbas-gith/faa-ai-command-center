import { neon } from "@neondatabase/serverless";
import { createHmac, randomBytes, randomUUID, scryptSync, timingSafeEqual } from "node:crypto";

// Server-only central database layer. DATABASE_URL and AUTH_SECRET are read
// from the server environment and are never returned, logged or exported.
export const SESSION_COOKIE = "avada_session";
export const DATABASE_MIGRATION = "20261226_avada_central_v1";

export type ServerUser = {
  id: string; identifier: string; email: string | null; username: string;
  fullName: string; role: string; department: string; status: string;
  createdAt: string; lastLoginAt: string | null;
};

type UserRow = ServerUser & {
  passwordHash: string; failedAttempts: number; lockedUntil: string | null;
};

export const databaseConfigured = (env: Record<string,string|undefined> = process.env) =>
  Boolean(env.DATABASE_URL?.trim());
export const serverAuthConfigured = (env: Record<string,string|undefined> = process.env) =>
  Boolean(env.DATABASE_URL?.trim() && env.AUTH_SECRET?.trim() && env.AUTH_URL?.trim());

function client() {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) throw new Error("DATABASE_URL is not configured");
  return neon(url);
}

let ready: Promise<void> | null = null;
export function ensureDatabase(): Promise<void> {
  if (!ready) {
    ready = (async () => {
      const sql = client();
      await sql`CREATE TABLE IF NOT EXISTS avada_migrations (
        name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())`;
      await sql`CREATE TABLE IF NOT EXISTS avada_users (
        id text PRIMARY KEY, identifier text NOT NULL UNIQUE, email text,
        username text NOT NULL UNIQUE, full_name text NOT NULL DEFAULT 'Tahir Abbas',
        role text NOT NULL DEFAULT 'Super Admin', department text NOT NULL DEFAULT 'Management',
        status text NOT NULL DEFAULT 'active', password_hash text NOT NULL,
        failed_attempts integer NOT NULL DEFAULT 0, locked_until timestamptz,
        created_at timestamptz NOT NULL DEFAULT now(), last_login_at timestamptz)`;
      await sql`CREATE TABLE IF NOT EXISTS avada_bootstrap (
        id integer PRIMARY KEY, user_id text NOT NULL REFERENCES avada_users(id))`;
      await sql`CREATE TABLE IF NOT EXISTS avada_sessions (
        token_hash text PRIMARY KEY, user_id text NOT NULL REFERENCES avada_users(id) ON DELETE CASCADE,
        expires_at timestamptz NOT NULL, revoked_at timestamptz,
        user_agent text, created_at timestamptz NOT NULL DEFAULT now(),
        last_activity_at timestamptz NOT NULL DEFAULT now())`;
      await sql`CREATE TABLE IF NOT EXISTS avada_records (
        id text PRIMARY KEY, company_id text NOT NULL DEFAULT 'fly-aviation-travel',
        module text NOT NULL, owner_id text REFERENCES avada_users(id),
        data jsonb NOT NULL, created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now(), deleted_at timestamptz)`;
      await sql`CREATE TABLE IF NOT EXISTS avada_audit (
        id text PRIMARY KEY, user_id text REFERENCES avada_users(id),
        action text NOT NULL, detail jsonb NOT NULL DEFAULT '{}'::jsonb,
        created_at timestamptz NOT NULL DEFAULT now())`;
      await sql`CREATE INDEX IF NOT EXISTS avada_records_module_idx
        ON avada_records(company_id, module, updated_at DESC) WHERE deleted_at IS NULL`;
      await sql`CREATE INDEX IF NOT EXISTS avada_sessions_user_idx
        ON avada_sessions(user_id, expires_at DESC)`;
      await sql`INSERT INTO avada_migrations(name) VALUES (${DATABASE_MIGRATION})
        ON CONFLICT (name) DO NOTHING`;
    })().catch((error) => { ready = null; throw error; });
  }
  return ready;
}

export async function databaseHealth() {
  if (!databaseConfigured()) return { configured: false, connected: false, migration: null as string | null, users: null as number | null };
  await ensureDatabase();
  const sql = client();
  const rows = await sql`SELECT
    (SELECT name FROM avada_migrations WHERE name=${DATABASE_MIGRATION}) AS migration,
    (SELECT count(*)::int FROM avada_users) AS users`;
  return { configured: true, connected: true, migration: rows[0]?.migration ?? null,
    users: Number(rows[0]?.users ?? 0) };
}

export function hashServerPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1 }).toString("hex");
  return `scrypt$16384$8$1$${salt}$${hash}`;
}
export function verifyServerPassword(password: string, stored: string) {
  const parts = stored.split("$");
  if (parts.length !== 6 || parts[0] !== "scrypt") return false;
  const expected = Buffer.from(parts[5], "hex");
  const actual = scryptSync(password, parts[4], expected.length,
    { N: Number(parts[1]), r: Number(parts[2]), p: Number(parts[3]) });
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
export function strongPassword(password: string) {
  return password.length >= 10 && /[a-z]/.test(password) && /[A-Z]/.test(password) &&
    /\d/.test(password) && /[^A-Za-z0-9]/.test(password);
}

const publicUser = (u: UserRow): ServerUser => ({
  id: u.id, identifier: u.identifier, email: u.email, username: u.username,
  fullName: u.fullName, role: u.role, department: u.department, status: u.status,
  createdAt: u.createdAt, lastLoginAt: u.lastLoginAt,
});

async function findUser(identifier: string): Promise<UserRow | null> {
  const sql = client();
  const rows = await sql`SELECT id, identifier, email, username, full_name AS "fullName",
    role, department, status, password_hash AS "passwordHash",
    failed_attempts AS "failedAttempts", locked_until AS "lockedUntil",
    created_at AS "createdAt", last_login_at AS "lastLoginAt"
    FROM avada_users WHERE identifier=${identifier} LIMIT 1`;
  return (rows[0] as UserRow | undefined) ?? null;
}

function sessionTokenHash(token: string) {
  const secret = process.env.AUTH_SECRET?.trim();
  if (!secret) throw new Error("AUTH_SECRET is not configured");
  return createHmac("sha256", secret).update(token).digest("hex");
}
async function createSession(userId: string, userAgent: string | null) {
  const token = randomBytes(32).toString("base64url");
  const sql = client();
  await sql`INSERT INTO avada_sessions(token_hash,user_id,expires_at,user_agent)
    VALUES (${sessionTokenHash(token)},${userId},now() + interval '30 days',${userAgent})`;
  return token;
}
async function audit(userId: string | null, action: string, detail: Record<string,unknown> = {}) {
  const sql = client();
  await sql`INSERT INTO avada_audit(id,user_id,action,detail)
    VALUES (${randomUUID()},${userId},${action},${JSON.stringify(detail)}::jsonb)`;
}

export async function loginOrCreateFirst(identifierRaw: string, password: string, userAgent: string | null) {
  if (!serverAuthConfigured()) throw new Error("Server authentication is not configured");
  await ensureDatabase();
  const identifier = identifierRaw.trim().toLowerCase();
  if (identifier.length < 3 || !password) return { ok: false as const, error: "Enter your email or username and password." };
  let user = await findUser(identifier);
  let created = false;
  if (!user) {
    const sql = client();
    const countRows = await sql`SELECT count(*)::int AS count FROM avada_users`;
    if (Number(countRows[0]?.count ?? 0) > 0)
      return { ok: false as const, error: "Email/username or password is incorrect. Please try again." };
    if (!strongPassword(password))
      return { ok: false as const, error: "Use a strong password: at least 10 characters with lowercase, uppercase, a number and a symbol." };
    const isEmail = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(identifier);
    const id = randomUUID();
    await sql`INSERT INTO avada_users(id,identifier,email,username,password_hash)
      VALUES (${id},${identifier},${isEmail ? identifier : null},
      ${isEmail ? identifier.split("@")[0] : identifier},${hashServerPassword(password)})`;
    const claim = await sql`INSERT INTO avada_bootstrap(id,user_id) VALUES (1,${id})
      ON CONFLICT (id) DO NOTHING RETURNING user_id`;
    if (!claim.length) {
      await sql`DELETE FROM avada_users WHERE id=${id}`;
      return { ok: false as const, error: "Email/username or password is incorrect. Please try again." };
    }
    user = await findUser(identifier);
    created = true;
    if (!user) throw new Error("Super Admin creation could not be verified");
    await audit(user.id, "super_admin_created", { source: "first_server_login" });
  }
  const sql = client();
  if (user.status !== "active" || (user.lockedUntil && new Date(user.lockedUntil) > new Date()) ||
      !verifyServerPassword(password, user.passwordHash)) {
    await sql`UPDATE avada_users SET failed_attempts=failed_attempts+1,
      locked_until=CASE WHEN failed_attempts+1>=5 THEN now()+interval '15 minutes' ELSE locked_until END
      WHERE id=${user.id}`;
    await audit(user.id, "login_failed", {});
    return { ok: false as const, error: "Email/username or password is incorrect. Please try again." };
  }
  await sql`UPDATE avada_users SET failed_attempts=0, locked_until=NULL, last_login_at=now() WHERE id=${user.id}`;
  const token = await createSession(user.id, userAgent);
  await audit(user.id, created ? "login_success_first" : "login_success", {});
  return { ok: true as const, created, token, user: publicUser(user) };
}

export async function userFromSessionToken(token: string | undefined): Promise<ServerUser | null> {
  if (!token || !serverAuthConfigured()) return null;
  await ensureDatabase();
  const sql = client();
  const rows = await sql`SELECT u.id,u.identifier,u.email,u.username,u.full_name AS "fullName",
    u.role,u.department,u.status,u.created_at AS "createdAt",u.last_login_at AS "lastLoginAt"
    FROM avada_sessions s JOIN avada_users u ON u.id=s.user_id
    WHERE s.token_hash=${sessionTokenHash(token)} AND s.revoked_at IS NULL
      AND s.expires_at>now() AND u.status='active' LIMIT 1`;
  if (!rows.length) return null;
  await sql`UPDATE avada_sessions SET last_activity_at=now() WHERE token_hash=${sessionTokenHash(token)}`;
  return rows[0] as ServerUser;
}
export async function revokeSession(token: string | undefined) {
  if (!token || !serverAuthConfigured()) return false;
  await ensureDatabase();
  const sql = client();
  const rows = await sql`UPDATE avada_sessions SET revoked_at=now()
    WHERE token_hash=${sessionTokenHash(token)} AND revoked_at IS NULL RETURNING user_id`;
  if (rows.length) await audit(String(rows[0].user_id), "logout", {});
  return rows.length > 0;
}

export async function listCentralRecords(moduleName: string, limit = 200) {
  await ensureDatabase();
  const sql = client();
  return sql`SELECT id,module,data,created_at AS "createdAt",updated_at AS "updatedAt"
    FROM avada_records WHERE company_id='fly-aviation-travel' AND module=${moduleName}
    AND deleted_at IS NULL ORDER BY updated_at DESC LIMIT ${Math.min(500, Math.max(1, limit))}`;
}
export async function createCentralRecord(user: ServerUser, moduleName: string, data: unknown) {
  await ensureDatabase();
  const sql = client(); const id = randomUUID();
  const rows = await sql`INSERT INTO avada_records(id,module,owner_id,data)
    VALUES (${id},${moduleName},${user.id},${JSON.stringify(data)}::jsonb)
    RETURNING id,module,data,created_at AS "createdAt",updated_at AS "updatedAt"`;
  await audit(user.id, "record_created", { module: moduleName, recordId: id });
  return rows[0];
}
export async function updateCentralRecord(user: ServerUser, id: string, data: unknown) {
  await ensureDatabase(); const sql = client();
  const rows = await sql`UPDATE avada_records SET data=${JSON.stringify(data)}::jsonb,updated_at=now()
    WHERE id=${id} AND deleted_at IS NULL
    RETURNING id,module,data,created_at AS "createdAt",updated_at AS "updatedAt"`;
  if (rows.length) await audit(user.id, "record_updated", { recordId: id });
  return rows[0] ?? null;
}
export async function deleteCentralRecord(user: ServerUser, id: string) {
  await ensureDatabase(); const sql = client();
  const rows = await sql`UPDATE avada_records SET deleted_at=now(),updated_at=now()
    WHERE id=${id} AND deleted_at IS NULL RETURNING id`;
  if (rows.length) await audit(user.id, "record_deleted", { recordId: id });
  return rows.length > 0;
}
export async function databaseReadWriteTest(user: ServerUser) {
  const marker = `health-${randomUUID()}`;
  const created = await createCentralRecord(user, "__health", { marker });
  const listed = await listCentralRecords("__health", 5);
  const found = listed.some((r: Record<string,unknown>) =>
    (r.data as {marker?:string} | null)?.marker === marker);
  const deleted = await deleteCentralRecord(user, String(created.id));
  return { created: Boolean(created.id), read: found, deleted };
}
