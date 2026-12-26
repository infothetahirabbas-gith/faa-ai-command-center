import { envelope, json } from "@/lib/server/envelope";
export const dynamic = "force-dynamic";
// Module 28 auth status. Server auth is NOT operational until
// DATABASE_URL and AUTH_SECRET/AUTH_URL are configured. This endpoint
// never issues sessions and never exposes account data.
export function GET() {
  const configured = Boolean(process.env.DATABASE_URL && process.env.AUTH_SECRET);
  return json(envelope({
    resource: "auth",
    status: configured ? "ok" : "not_connected",
    data: {
      version: "1.0.0", module: 28, serverAuthConfigured: configured,
      localVault: "Browser-local accounts with salted PBKDF2-SHA256 hashes",
      serverSpec: "Argon2id hashing, HTTP-only Secure SameSite session cookies, CSRF protection, server-side zero-trust authorization on every API",
      faceProvider: "not_connected",
      missing: configured ? [] : ["DATABASE_URL", "AUTH_SECRET", "AUTH_URL", "Face verification provider"],
    },
    source: "Application runtime", freshness: "Live process check",
    message: configured ? "Server auth configured." : "Server auth not connected. Local account vault active, auth gate default OFF to prevent owner lockout.",
  }));
}
