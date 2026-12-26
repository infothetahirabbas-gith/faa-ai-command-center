// Access Management, local workspace grants until production auth and
// database connect. Invite codes are generated locally; real email invites
// and server login activate with AUTH_SECRET, AUTH_URL and DATABASE_URL.
export const ACCESS_KEY = "faa-access-v1";
export const ACCESS_MODULES = [
  "dashboard", "assistant", "marketing", "leads", "calling", "whatsapp", "sales",
  "customers", "bookings", "finance", "employees", "branches", "reports", "automation",
  "notifications", "settings", "hr", "intelligence", "knowledge", "communication",
  "search", "security", "audit",
];
export type ModulePermission = { view: boolean; comment: boolean; edit: boolean; export: boolean };
export type PermissionMatrix = Record<string, ModulePermission>;
export type AccessPreset = "Full" | "Manager" | "Staff" | "View only" | "Custom";
export type AccessGrant = {
  id: string; name: string; email: string; phone: string; role: string; branch: string;
  preset: AccessPreset; matrix: PermissionMatrix; expiry: string;
  scope?: "module" | "record" | "report" | "dashboard"; scopeId?: string; scopeTitle?: string;
  status: "Active" | "Paused" | "Revoked"; inviteCode: string; createdAt: string; updatedAt: string;
};
const perm = (view: boolean, edit: boolean, exp: boolean): ModulePermission => ({ view, comment: view, edit, export: exp });
export function presetMatrix(preset: AccessPreset): PermissionMatrix {
  const matrix: PermissionMatrix = {};
  for (const m of ACCESS_MODULES) {
    if (preset === "Full") matrix[m] = perm(true, true, true);
    else if (preset === "View only") matrix[m] = perm(true, false, false);
    else if (preset === "Manager") matrix[m] = ["settings", "security", "audit"].includes(m) ? perm(true, false, false) : perm(true, true, true);
    else if (preset === "Staff") matrix[m] = ["dashboard", "assistant", "leads", "calling", "whatsapp", "sales", "customers", "bookings", "knowledge", "communication", "search"].includes(m)
      ? perm(true, true, false) : perm(false, false, false);
    else matrix[m] = perm(true, false, false);
  }
  return matrix;
}
export function validateGrant(input: { name: string; email: string; phone: string; role: string }): Record<string, string> {
  const errors: Record<string, string> = {};
  if (input.name.trim().length < 2) errors.name = "Person name likhein.";
  if (!input.email.trim() && !input.phone.trim()) errors.contact = "Email ya phone lazmi hai access dene ke liye.";
  if (input.email.trim() && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(input.email.trim())) errors.email = "Email sahi likhein.";
  if (!input.role.trim()) errors.role = "Role select karein, Super Admin ya GM bhi available hai.";
  return errors;
}
export function makeInviteCode(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  return `FAA-${hash.toString(36).toUpperCase().padStart(6, "0").slice(0, 6)}`;
}
export function createGrant(input: Omit<AccessGrant, "id" | "inviteCode" | "createdAt" | "updatedAt" | "matrix"> & { matrix?: PermissionMatrix },
  id: string, now: string): AccessGrant {
  return { ...input, id, matrix: input.matrix ?? presetMatrix(input.preset),
    inviteCode: makeInviteCode(`${input.email || input.phone}-${id}-${now}`), createdAt: now, updatedAt: now };
}
export function activeSuperAdminGrants(grants: AccessGrant[]): number {
  return grants.filter((g) => g.role === "Super Admin" && g.status === "Active").length;
}
export function changeGrantStatus(grants: AccessGrant[], id: string, status: AccessGrant["status"], now: string):
  { grants: AccessGrant[]; blocked: boolean } {
  const target = grants.find((g) => g.id === id);
  if (target && target.role === "Super Admin" && target.status === "Active" && status !== "Active" && activeSuperAdminGrants(grants) <= 1) {
    return { grants, blocked: true };
  }
  return { grants: grants.map((g) => g.id === id ? { ...g, status, updatedAt: now } : g), blocked: false };
}
export function removeGrant(grants: AccessGrant[], id: string): { grants: AccessGrant[]; blocked: boolean } {
  const target = grants.find((g) => g.id === id);
  if (target && target.role === "Super Admin" && target.status === "Active" && activeSuperAdminGrants(grants) <= 1) {
    return { grants, blocked: true };
  }
  return { grants: grants.filter((g) => g.id !== id), blocked: false };
}
export function whoHasAccess(grants: AccessGrant[]): string {
  const active = grants.filter((g) => g.status === "Active");
  if (!active.length) return "Abhi kisi ko access nahi diya gaya local workspace mein. Settings mein Give Access se Super Admin, GM ya kisi bhi person ko access dein.";
  return `Access list (local workspace, production auth pending): ${active.map((g) => `${g.name} (${g.role}, ${g.branch}, ${g.preset})`).join("; ")}. Total active: ${active.length}.`;
}

// Single-thing access: one module, one record, one report or dashboard view.
export function inviteUrl(origin: string, grant: AccessGrant): string {
  return `${origin.replace(/\/$/, "")}/settings/?invite=${encodeURIComponent(grant.inviteCode)}`;
}
export function inviteMessage(grant: AccessGrant, origin: string): string {
  const thing = grant.scope === "record" ? `record "${grant.scopeTitle}"` :
    grant.scope === "report" ? `report "${grant.scopeTitle}"` :
    grant.scope === "dashboard" ? "dashboard view" : `${grant.scopeTitle || "FAA AI Command Center"} module`;
  return `Assalam o alaikum ${grant.name}, aap ko FAA AI Command Center mein ${thing} ka access diya gaya hai. Role: ${grant.role}. Invite link: ${inviteUrl(origin, grant)} Invite code: ${grant.inviteCode}${grant.expiry ? ` Expiry: ${grant.expiry}.` : ""} Note: real login production auth connect hone par activate hoga.`;
}
export function mailtoInvite(grant: AccessGrant, origin: string): string {
  return `mailto:${encodeURIComponent(grant.email)}?subject=${encodeURIComponent("FAA AI Command Center access invite")}&body=${encodeURIComponent(inviteMessage(grant, origin))}`;
}
export function whatsappInvite(grant: AccessGrant, origin: string): string {
  const number = grant.phone.replace(/[^\d]/g, "");
  return `https://wa.me/${number}?text=${encodeURIComponent(inviteMessage(grant, origin))}`;
}
