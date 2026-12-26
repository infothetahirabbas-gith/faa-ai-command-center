// RBAC scaffold. Defines the permission model enforced server side once the
// database and auth provider connect. NOT production authentication: no
// session is issued here and no page claims to be secured by it.
export type Role = "super_admin" | "ceo" | "admin" | "branch_manager" | "department_head" | "sales" | "calling" | "marketing" | "finance" | "hr" | "viewer";
export type Permission =
  | "dashboard.view" | "assistant.use" | "marketing.view" | "leads.view" | "leads.assign"
  | "calling.view" | "whatsapp.view" | "whatsapp.reply" | "sales.view" | "customers.view"
  | "bookings.view" | "finance.view" | "employees.view" | "hr.view" | "branches.view"
  | "reports.view" | "reports.export" | "intelligence.view" | "automation.manage"
  | "knowledge.view" | "knowledge.manage" | "communication.view" | "search.use"
  | "settings.manage" | "security.manage" | "audit.view" | "actions.approve";

export const ALL_PERMISSIONS: Permission[] = [
  "dashboard.view","assistant.use","marketing.view","leads.view","leads.assign","calling.view",
  "whatsapp.view","whatsapp.reply","sales.view","customers.view","bookings.view","finance.view",
  "employees.view","hr.view","branches.view","reports.view","reports.export","intelligence.view",
  "automation.manage","knowledge.view","knowledge.manage","communication.view","search.use",
  "settings.manage","security.manage","audit.view","actions.approve",
];

export const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  // Super Admin is the top role: full permissions, all branches. Local
  // workspace role until production auth credentials connect.
  super_admin: ALL_PERMISSIONS,
  ceo: ALL_PERMISSIONS,
  admin: ["dashboard.view","assistant.use","settings.manage","security.manage","audit.view","reports.view","branches.view","employees.view","hr.view","knowledge.manage","search.use","actions.approve"],
  branch_manager: ["dashboard.view","assistant.use","leads.view","leads.assign","sales.view","bookings.view","employees.view","hr.view","reports.view","intelligence.view","knowledge.view","communication.view","search.use","actions.approve"],
  department_head: ["dashboard.view","assistant.use","leads.view","reports.view","intelligence.view","knowledge.view","communication.view","search.use"],
  sales: ["assistant.use","leads.view","whatsapp.view","whatsapp.reply","sales.view","customers.view","bookings.view","knowledge.view","communication.view","search.use"],
  calling: ["assistant.use","calling.view","leads.view","knowledge.view","communication.view"],
  marketing: ["assistant.use","marketing.view","leads.view","reports.view","intelligence.view","knowledge.view","communication.view","search.use"],
  finance: ["assistant.use","finance.view","bookings.view","reports.view","reports.export","knowledge.view","search.use"],
  hr: ["assistant.use","employees.view","hr.view","branches.view","knowledge.view","communication.view","search.use"],
  viewer: ["dashboard.view"],
};
export const branchScoped = (role: Role) => role !== "super_admin" && role !== "ceo" && role !== "admin";
export function can(role: Role, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role]?.includes(permission) ?? false;
}
export type AuthContext = { role: Role; userId: string | null; branchId: string | null; authenticated: boolean };
/** Until auth connects every request is unauthenticated. Tools check this. */
export const ANONYMOUS_CONTEXT: AuthContext = { role: "viewer", userId: null, branchId: null, authenticated: false };
export const AUTH_STATUS = "Scaffolded, pending database and auth credentials. Not production authentication.";
