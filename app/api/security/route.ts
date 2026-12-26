import { envelope, json } from "@/lib/server/envelope";
import { ROLE_PERMISSIONS, AUTH_STATUS, branchScoped, type Role } from "@/lib/auth";
export const dynamic = "force-dynamic";
export function GET() {
  return json(envelope({
    resource: "security", status: "ok",
    data: { authStatus: AUTH_STATUS, enforced: false,
      roles: Object.entries(ROLE_PERMISSIONS).map(([role, permissions]) => ({
        role, permissions, branchScoped: branchScoped(role as Role) })) },
    source: "RBAC scaffold in code", freshness: "Static model",
    message: "Permission model is defined. Enforcement activates with auth and database credentials.",
  }));
}
