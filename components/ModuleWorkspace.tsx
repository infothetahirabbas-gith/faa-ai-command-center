"use client";
import { useEffect, useMemo, useState } from "react";
import { ROLE_PERMISSIONS } from "@/lib/auth";
import { RecoveryCodesSettings } from "@/components/AuthPanel";
import CredentialCenter from "@/components/CredentialCenter";
import { canSendReply, inboxItems, replyLink, unreadSummary, type ReplyDraft } from "@/lib/inbox";
import {
  MEMORY_KEY, MEMORY_REFRESH_KEY, SEED_FACTS, findConflicts, knowledgeAnswer, memoryStats,
  mergeFacts, type MemoryFact,
} from "@/lib/knowledge";
import {
  CUSTOM_FIELDS_KEY, CUSTOM_MODULES_KEY, INTEGRATION_SLOTS, MODULE_ICONS, addCustomField,
  buildBackup, createCustomModule, type CustomField, type CustomModule,
} from "@/lib/expand";
import {
  ACCESS_KEY, ACCESS_MODULES, changeGrantStatus, createGrant, inviteUrl, mailtoInvite,
  presetMatrix, removeGrant, validateGrant, whatsappInvite,
  type AccessGrant, type AccessPreset, type PermissionMatrix,
} from "@/lib/access";
import { INTEGRATIONS } from "@/lib/integrations";
import { MODULES, REPORT_TYPES } from "@/lib/modules";
import {
  AUDIT_KEY, EMPLOYEE_ASSIGN_MODULES, EMPLOYEE_ROLES, OPTIONS_KEY, OPTION_SETS,
  READ_KEY, RECORDS_KEY, RULES_KEY, STATUSES, WHATSAPP_KEY, activeRecords, addCustomOption, buildAnalysisSummary, assistantLocalAnswer, computeKpis, computeSalesTotals,
  createEmployeeRecord, dateInRange, deriveNotifications, downloadFile,
  employeesFromRecords, filterRecords, findDuplicate, generateReport, globalSearch,
  importRecords, loadJson, mergeOptions, migrateDrafts, moduleTotals, paginate,
  permanentDelete, rate, recordsToCsv, removeRecords, restoreRecords, runAutomation,
  saveJson, trashedRecords, validateEmployee, validateRecord, validateWhatsAppConnection,
  whatsappStatus,
  type AuditEntry, type AutomationRule, type CustomOptions, type LocalRecord, type WhatsAppConnection,
} from "@/lib/local";

type Props = { slug: string; nav: string; columns: string[]; integrations: string[] };
const inputCls = "surface mt-1 w-full rounded-xl px-4 py-3";
const btnCls = "surface rounded-full px-4 py-2 text-sm font-bold";
const primaryCls = "rounded-full bg-[#0e7490] px-5 py-2.5 text-sm font-bold text-white";

// Rich dropdown fields per module. Every select has presets plus inline
// "Add new option"; custom options persist locally and are reused.
type OptionField = { key: string; label: string; set: string };
const F = (key: string, label: string): OptionField => ({ key, label, set: key });
const OPTION_FIELDS: Record<string, OptionField[]> = {
  calling: [F("outcome", "Call status / outcome"), F("followUpType", "Follow-up type"), F("priority", "Priority"), F("service", "Service")],
  leads: [F("leadSource", "Lead source"), F("service", "Service"), F("priority", "Priority"), F("followUpType", "Follow-up type")],
  whatsapp: [F("priority", "Priority"), F("followUpType", "Follow-up type"), F("service", "Service")],
  sales: [F("service", "Service"), F("currency", "Currency"), F("priority", "Priority"), F("followUpType", "Follow-up type"), F("paymentStatus", "Payment status"), F("paymentMethod", "Payment method")],
  bookings: [F("service", "Service"), F("currency", "Currency"), F("paymentStatus", "Payment status"), F("paymentMethod", "Payment method"), F("priority", "Priority")],
  customers: [F("service", "Service"), F("followUpType", "Follow-up type"), F("paymentStatus", "Payment status"), F("priority", "Priority")],
  finance: [F("currency", "Currency"), F("paymentStatus", "Payment status"), F("paymentMethod", "Payment method"), F("department", "Department")],
  employees: [F("department", "Department")],
  hr: [F("department", "Department"), { key: "outcome", label: "Leave type", set: "leaveType" }],
  branches: [F("department", "Department"), F("priority", "Priority")],
  marketing: [F("leadSource", "Lead source"), F("service", "Service"), F("priority", "Priority")],
  notifications: [F("priority", "Priority"), F("department", "Department")],
  communication: [F("priority", "Priority"), F("department", "Department")],
  knowledge: [F("department", "Department"), F("priority", "Priority")],
};
const DEFAULT_OPTION_FIELDS: OptionField[] = [F("priority", "Priority"), F("department", "Department")];
const ADD_PERSON_LABEL: Record<string, string> = {
  employees: "+ Add Employee", customers: "+ Add Customer", leads: "+ Add Lead Contact",
  calling: "+ Add Caller / Contact", whatsapp: "+ Add WhatsApp Contact", settings: "+ Add User",
  security: "+ Add User", branches: "+ Add Branch Manager", hr: "+ Add Team Member",
  communication: "+ Add Team Member", sales: "+ Add Customer / Sale", bookings: "+ Add Customer / Booking",
};

function OptionSelect({ label, setKey, presets, value, custom, onChange, onAddCustom, emptyLabel }: {
  label: string; setKey: string; presets?: string[]; value: string; custom: CustomOptions;
  onChange: (v: string) => void; onAddCustom: (setKey: string, v: string) => string; emptyLabel?: string;
}) {
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState("");
  const options = mergeOptions(presets ?? OPTION_SETS[setKey] ?? [], custom[setKey]);
  return (
    <div>
      <label className="text-sm font-semibold">{label}
        <select value={value} onChange={(e) => onChange(e.target.value)} className={inputCls} aria-label={label}>
          <option value="">{emptyLabel ?? `Select ${label.toLowerCase()}`}</option>
          {options.map((o) => <option key={o} value={o}>{o}</option>)}
          {value && !options.includes(value) ? <option value={value}>{value}</option> : null}
        </select></label>
      {adding ? (
        <div className="mt-2 flex gap-2">
          <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder={`New ${label.toLowerCase()} option`} className="surface w-full rounded-xl px-3 py-2 text-sm" aria-label={`New ${label} option`} />
          <button type="button" className={btnCls} onClick={() => { const v = onAddCustom(setKey, draft); if (v) onChange(v); setDraft(""); setAdding(false); }}>Add</button>
          <button type="button" className={btnCls} onClick={() => setAdding(false)}>Cancel</button>
        </div>
      ) : (
        <button type="button" className="mt-1 text-xs font-bold text-[#0e7490]" onClick={() => setAdding(true)}>+ Add new option</button>
      )}
    </div>
  );
}

// Fully working workspace for every module. Records entered here persist
// durably in this browser and drive search, KPIs, reports, automation,
// notifications, global search, audit and the assistant. They are labelled
// local workspace data, never connected company data. External sources stay
// honestly Not connected until Tahir provides credentials.
export default function ModuleWorkspace({ slug, nav, integrations }: Props) {
  const [tab, setTab] = useState<"records" | "create" | "tools" | "api">("records");
  const [all, setAll] = useState<LocalRecord[]>([]);
  const [audit, setAudit] = useState<AuditEntry[]>([]);
  const [rules, setRules] = useState<AutomationRule[]>([]);
  const [readIds, setReadIds] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All statuses");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [notice, setNotice] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [editingId, setEditingId] = useState<string | null>(null);
  const emptyForm = { title: "", detail: "", status: "New", owner: "", branch: "", value: "", employee: "", employeeRole: "", department: "", priority: "", leadSource: "", service: "", followUpType: "", outcome: "", paymentStatus: "", paymentMethod: "", email: "", phone: "", currency: "PKR" };
  const [form, setForm] = useState(emptyForm);
  const [customOptions, setCustomOptions] = useState<CustomOptions>({});
  const [employeeFilter, setEmployeeFilter] = useState("All employees");
  const [showAddEmployee, setShowAddEmployee] = useState(false);
  const [empForm, setEmpForm] = useState({ name: "", role: "GM (General Manager)", branch: "", department: "", email: "" });
  const [empErrors, setEmpErrors] = useState<Record<string, string>>({});
  const [adminForm, setAdminForm] = useState({ name: "", email: "", role: "Super Admin", branch: "All Branches" });
  const [branchFilter, setBranchFilter] = useState("All branches");
  const [serviceFilter, setServiceFilter] = useState("All services");
  const [paymentFilter, setPaymentFilter] = useState("All payment statuses");
  const [dateFrom, setDateFrom] = useState(""); const [dateTo, setDateTo] = useState("");
  const [pageSize, setPageSize] = useState(10);
  const [showTrash, setShowTrash] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [lastRemoved, setLastRemoved] = useState<string[]>([]);
  const [waConn, setWaConn] = useState<WhatsAppConnection | null>(null);
  const [showWa, setShowWa] = useState(true);
  const [waNotice, setWaNotice] = useState("");
  const [grants, setGrants] = useState<AccessGrant[]>([]);
  const [grantForm, setGrantForm] = useState({ name: "", email: "", phone: "", role: "Manager", branch: "All Branches", preset: "Manager" as AccessPreset, expiry: "", scope: "module" as AccessGrant["scope"], scopeId: slug, scopeTitle: nav });
  const [grantMatrix, setGrantMatrix] = useState<PermissionMatrix>(() => presetMatrix("Manager"));
  const [editingGrant, setEditingGrant] = useState<string | null>(null);
  const [showAccess, setShowAccess] = useState(false);
  const [replyDraft, setReplyDraft] = useState<ReplyDraft | null>(null);
  const [emailConnect, setEmailConnect] = useState({ method: "Gmail OAuth", email: "", imapHost: "", imapPort: "993", username: "" });
  const [memoryFacts, setMemoryFacts] = useState<MemoryFact[]>(SEED_FACTS);
  const [memoryRefresh, setMemoryRefresh] = useState("");
  const [factForm, setFactForm] = useState({ topic: "company", fact: "", source: "Manual owner fact", sourceUrl: "" });
  const [editingFact, setEditingFact] = useState<string | null>(null);
  const [customModules, setCustomModules] = useState<CustomModule[]>([]);
  const [customFields, setCustomFields] = useState<CustomField[]>([]);
  const [customValues, setCustomValues] = useState<Record<string, string>>({});
  const [moduleForm, setModuleForm] = useState({ name: "", icon: "Grid" });
  const [fieldForm, setFieldForm] = useState({ module: slug, label: "", type: "text" as CustomField["type"], options: "" });
  const [aiStatus, setAiStatus] = useState("");
  const [aiModel, setAiModel] = useState("gemini-2.5-flash");
  const [aiQuestion, setAiQuestion] = useState("");
  const [aiAnswer, setAiAnswer] = useState("");
  const [aiBusy, setAiBusy] = useState(false);
  const [waForm, setWaForm] = useState({ number: "", displayName: "", branch: "", employee: "", employeeRole: "", method: "Official WhatsApp Business Platform API", phoneNumberId: "", wabaId: "", accessToken: "", verifyToken: "" });
  const [apiState, setApiState] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [apiMessage, setApiMessage] = useState("");
  const [reportType, setReportType] = useState(REPORT_TYPES[0]);
  const [reportText, setReportText] = useState("");
  const [ruleForm, setRuleForm] = useState({ name: "", module: "leads", status: "New", action: "task" as "task" | "notification" });
  const [runLog, setRunLog] = useState<string[]>([]);
  const [role, setRole] = useState("super_admin");
  const [globalQuery, setGlobalQuery] = useState("");

  useEffect(() => {
    const loaded = migrateDrafts(loadJson<LocalRecord[]>(RECORDS_KEY, []));
    setAll(loaded); saveJson(RECORDS_KEY, loaded);
    setAudit(loadJson<AuditEntry[]>(AUDIT_KEY, []));
    setRules(loadJson<AutomationRule[]>(RULES_KEY, []));
    setReadIds(loadJson<string[]>(READ_KEY, []));
    setCustomOptions(loadJson<CustomOptions>(OPTIONS_KEY, {}));
    setGrants(loadJson<AccessGrant[]>(ACCESS_KEY, []));
    setCustomModules(loadJson<CustomModule[]>(CUSTOM_MODULES_KEY, []));
    setMemoryFacts(mergeFacts(SEED_FACTS, loadJson<MemoryFact[]>(MEMORY_KEY, [])));
    setMemoryRefresh(loadJson<string>(MEMORY_REFRESH_KEY, ""));
    setCustomFields(loadJson<CustomField[]>(CUSTOM_FIELDS_KEY, []));
    const wa = loadJson<WhatsAppConnection | null>(WHATSAPP_KEY, null);
    setWaConn(wa); if (wa) setWaForm({ ...wa });
    // Deep link auto-open: homepage cards land on a working open panel, never a dead page.
    const open = new URLSearchParams(window.location.search).get("open");
    if (open === "connect") { setShowWa(true); setNotice("Connect WhatsApp form khul gaya hai. Neeche details bhar kar Save connection dabayein."); }
    if (open === "email") setNotice("Connect Email panel khul gaya hai. Email setup yahin pehli screen par hai.");
    if (open === "create") { setTab("create"); setNotice("Add form khul gaya hai. Details bhar kar Save dabayein."); }
    if (open === "access") { setTab("tools"); setShowAccess(true); setNotice("Give Access panel khul gaya hai. Person, email/WhatsApp aur permissions set karein."); }
    if (open === "expand") { setTab("tools"); setNotice("Expand System panel khul gaya hai. Custom module ya field add karein."); }
    if (open === "memory") setNotice("Company Memory khul gayi hai. Dono sites ke facts source ke saath neeche hain.");
    if (open === "ai") { setTab("tools"); setNotice("AI Analysis panel khul gaya hai. Sawal likh kar analysis chalain."); }
    if (open === "records") setTab("records");
    if (open) setTimeout(() => {
      const el = document.getElementById(open === "connect" ? "connect-whatsapp" : open === "email" ? "inbox-agent" : open === "memory" ? "company-memory" : "workspace");
      el?.scrollIntoView({ behavior: "smooth", block: "start" });
      el?.querySelector<HTMLElement>("input, select, textarea, button")?.focus({ preventScroll: true });
    }, 350);
  }, []);

  const mine = useMemo(() => activeRecords(all).filter((r) => r.module === slug), [all, slug]);
  const trash = useMemo(() => trashedRecords(all).filter((r) => r.module === slug), [all, slug]);
  const visible = useMemo(() => filterRecords(mine, query, statusFilter, sort, employeeFilter).filter((r) =>
    (branchFilter === "All branches" || r.branch === branchFilter) &&
    (serviceFilter === "All services" || r.service === serviceFilter) &&
    (paymentFilter === "All payment statuses" || r.paymentStatus === paymentFilter) &&
    dateInRange(r.createdAt, dateFrom, dateTo)),
    [mine, query, statusFilter, sort, employeeFilter, branchFilter, serviceFilter, paymentFilter, dateFrom, dateTo]);
  const totals = useMemo(() => moduleTotals(all, slug), [all, slug]);
  const salesTotals = useMemo(() => computeSalesTotals(all), [all]);
  const employees = useMemo(() => employeesFromRecords(all), [all]);
  const assignEmployee = EMPLOYEE_ASSIGN_MODULES.includes(slug);
  const optionFields = OPTION_FIELDS[slug] ?? DEFAULT_OPTION_FIELDS;
  const statusPresets = slug === "bookings" ? OPTION_SETS.bookingStatus : slug === "hr" ? OPTION_SETS.attendance : STATUSES;
  const { pageItems, pages, page: safePage } = paginate(visible, page, pageSize === 0 ? Math.max(1, visible.length) : pageSize);
  const kpis = useMemo(() => computeKpis(mine), [mine]);
  const notifications = useMemo(() => deriveNotifications(all, readIds), [all, readIds]);

  function persistAll(next: LocalRecord[], action: string, detail: string) {
    setAll(next); saveJson(RECORDS_KEY, next);
    const entry: AuditEntry = { id: String(Date.now()), at: new Date().toISOString(), actor: "Local workspace user", action, module: slug, detail };
    const nextAudit = [entry, ...audit].slice(0, 500);
    setAudit(nextAudit); saveJson(AUDIT_KEY, nextAudit);
  }

  function addOption(setKey: string, value: string): string {
    const out = addCustomOption(customOptions, setKey, value);
    if (out.added) { setCustomOptions(out.custom); saveJson(OPTIONS_KEY, out.custom); setNotice(`Option "${out.value}" added and saved in this browser. It will appear in this dropdown everywhere.`); }
    return out.value;
  }
  function saveEmployee(fromSettings = false) {
    const src = fromSettings ? adminForm : empForm;
    const errs = validateEmployee({ name: src.name, role: src.role });
    if (!fromSettings) setEmpErrors(errs);
    if (Object.keys(errs).length) { if (fromSettings) setNotice(errs.name ?? errs.role ?? ""); return; }
    const now = new Date().toISOString();
    const record = createEmployeeRecord({ name: src.name, role: src.role, branch: src.branch, department: "department" in src ? String(src.department ?? "") : "", email: src.email }, String(Date.now()), now);
    persistAll([record, ...all], src.role === "Super Admin" ? "super_admin.added" : "employee.created", `${record.title} (${src.role})`);
    setForm((f) => ({ ...f, employee: record.title, employeeRole: src.role, owner: record.title }));
    setNotice(`${record.title} added as ${src.role} in Employees and selected here. Local workspace role until production auth credentials connect, not real server auth.`);
    setEmpForm({ name: "", role: "GM (General Manager)", branch: "", department: "", email: "" });
    setAdminForm({ name: "", email: "", role: "Super Admin", branch: "All Branches" });
    setShowAddEmployee(false);
  }
  function submit(e: React.FormEvent) {
    e.preventDefault();
    const errs = validateRecord(form);
    setErrors(errs);
    if (Object.keys(errs).length) { setNotice(""); return; }
    const dup = findDuplicate(all, slug, form.phone, form.email, editingId ?? undefined);
    if (dup && !window.confirm(`Duplicate warning: "${dup.title}" already exists with this phone or email. Phir bhi add karein?`)) return;
    const now = new Date().toISOString();
    const value = form.value.trim() === "" ? null : Number(form.value);
    if (slug === "employees") { form.employee = form.title.trim(); form.owner = form.title.trim(); }
    if (editingId) {
      persistAll(all.map((r) => r.id === editingId ? { ...r, ...form, value, customFields: customValues, updatedAt: now } : r), "record.updated", form.title);
      setNotice("Record updated and saved in this browser. Local workspace data, not connected company data.");
    } else {
      const record: LocalRecord = { id: String(Date.now()), module: slug, ...form, value, customFields: customValues, createdAt: now, updatedAt: now };
      persistAll([record, ...all], "record.created", form.title);
      setNotice("Record saved in this browser and now drives KPIs, reports, search and notifications here. It is local workspace data until the database connects.");
    }
    setForm(emptyForm); setCustomValues({});
    setEditingId(null); setTab("records");
  }
  function startEdit(r: LocalRecord) {
    setEditingId(r.id);
    setForm({ ...emptyForm, title: r.title, detail: r.detail, status: r.status, owner: r.owner, branch: r.branch, value: r.value == null ? "" : String(r.value),
      employee: r.employee ?? "", employeeRole: r.employeeRole ?? "", department: r.department ?? "", priority: r.priority ?? "",
      leadSource: r.leadSource ?? "", service: r.service ?? "", followUpType: r.followUpType ?? "", outcome: r.outcome ?? "",
      paymentStatus: r.paymentStatus ?? "", paymentMethod: r.paymentMethod ?? "", email: r.email ?? "", phone: r.phone ?? "", currency: r.currency ?? "PKR" });
    setCustomValues(r.customFields ?? {});
    setTab("create");
  }
  function removeMany(recordsToRemove: LocalRecord[]) {
    if (!recordsToRemove.length) return;
    const names = recordsToRemove.map((r) => r.title).join(", ");
    if (!window.confirm(`Remove ${recordsToRemove.length} record(s): ${names}? Ye Trash mein jayenge, Undo/Restore available hai.`)) return;
    const out = removeRecords(all, recordsToRemove.map((r) => r.id), new Date().toISOString());
    persistAll(out.records, "record.removed", names);
    setLastRemoved(out.removed); setSelected([]);
    setNotice(out.blocked.length
      ? `Warning: last Super Admin remove nahi ho sakta (${out.blocked.join(", ")}). Baqi ${out.removed.length} removed to Trash.`
      : `${out.removed.length} record(s) removed to Trash. Undo button se wapas la sakte hain.`);
  }
  function remove(r: LocalRecord) { removeMany([r]); }
  function undoRemove() {
    if (!lastRemoved.length) return;
    persistAll(restoreRecords(all, lastRemoved, new Date().toISOString()), "record.restored", `${lastRemoved.length} records restored`);
    setNotice("Removed records restored."); setLastRemoved([]);
  }
  function restoreOne(r: LocalRecord) {
    persistAll(restoreRecords(all, [r.id], new Date().toISOString()), "record.restored", r.title);
    setNotice(`"${r.title}" restored from Trash.`);
  }
  function deleteForever(r: LocalRecord) {
    if (!window.confirm(`Permanently delete "${r.title}"? Ye wapas nahi aayega.`)) return;
    if (!window.confirm(`Second confirmation: "${r.title}" hamesha ke liye delete kar dein?`)) return;
    persistAll(permanentDelete(all, [r.id]), "record.permanently_deleted", r.title);
    setNotice(`"${r.title}" permanently deleted.`);
  }
  function persistGrants(next: AccessGrant[], action: string, detail: string) {
    setGrants(next); saveJson(ACCESS_KEY, next);
    persistAll(all, action, detail);
  }
  function saveGrant() {
    const errs = validateGrant(grantForm);
    if (Object.keys(errs).length) { setNotice(Object.values(errs).join(" ")); return; }
    const now = new Date().toISOString();
    if (editingGrant) {
      persistGrants(grants.map((g) => g.id === editingGrant ? { ...g, ...grantForm, matrix: grantMatrix, updatedAt: now } : g),
        "access.changed", `${grantForm.name} (${grantForm.role}, ${grantForm.scopeTitle})`);
      setNotice(`Access updated for ${grantForm.name}.`);
    } else {
      const grant = createGrant({ ...grantForm, status: "Active", matrix: grantMatrix }, String(Date.now()), now);
      persistGrants([grant, ...grants], "access.granted", `${grant.name} (${grant.role}, ${grant.scope}: ${grant.scopeTitle})`);
      setNotice(`Access given to ${grant.name}. Invite code ${grant.inviteCode}. Send by Email ya WhatsApp button se bhejein, real login production auth ke baad activate hoga.`);
    }
    setEditingGrant(null);
    setGrantForm({ name: "", email: "", phone: "", role: "Manager", branch: "All Branches", preset: "Manager", expiry: "", scope: "module", scopeId: slug, scopeTitle: nav });
    setGrantMatrix(presetMatrix("Manager"));
  }
  function grantStatus(g: AccessGrant, status: AccessGrant["status"]) {
    const out = changeGrantStatus(grants, g.id, status, new Date().toISOString());
    if (out.blocked) { setNotice(`Warning: last Super Admin (${g.name}) pause/revoke nahi ho sakta.`); return; }
    persistGrants(out.grants, status === "Revoked" ? "access.revoked" : "access.changed", `${g.name} access ${status}`);
    setNotice(`${g.name} access ${status}.`);
  }
  function deleteGrant(g: AccessGrant) {
    if (!window.confirm(`Remove access grant for ${g.name}?`)) return;
    const out = removeGrant(grants, g.id);
    if (out.blocked) { setNotice(`Warning: last Super Admin (${g.name}) remove nahi ho sakta.`); return; }
    persistGrants(out.grants, "access.removed", `${g.name} access removed`);
    setNotice(`${g.name} access removed.`);
  }
  function shareRecord(r: LocalRecord) {
    setGrantForm((f) => ({ ...f, scope: "record", scopeId: r.id, scopeTitle: r.title }));
    setShowAccess(true);
    setNotice(`Give Access: single record "${r.title}" select ho gaya. Neeche Access panel mein person, email/WhatsApp aur permissions set karein.`);
  }
  function saveCustomModule() {
    const out = createCustomModule(moduleForm, customModules, new Date().toISOString());
    if (!out.module) { setNotice(out.error); return; }
    const next = [...customModules, out.module];
    setCustomModules(next); saveJson(CUSTOM_MODULES_KEY, next);
    persistAll(all, "module.created", out.module.name);
    setNotice(`Custom module "${out.module.name}" ban gaya. Nav, dashboard, search, reports aur access matrix mein shamil hai. Open: /custom/?slug=${out.module.slug}`);
    setModuleForm({ name: "", icon: "Grid" });
  }
  function saveCustomField() {
    const out = addCustomField(customFields, fieldForm, String(Date.now()));
    if (out.error) { setNotice(out.error); return; }
    setCustomFields(out.fields); saveJson(CUSTOM_FIELDS_KEY, out.fields);
    persistAll(all, "field.created", `${fieldForm.label} on ${fieldForm.module}`);
    setNotice(`Custom field "${fieldForm.label}" add ho gaya ${fieldForm.module} mein.`);
    setFieldForm({ module: slug, label: "", type: "text", options: "" });
  }
  function exportBackup() {
    const backup = buildBackup({ records: all, customOptions, accessGrants: grants, customModules, customFields, audit, rules });
    downloadFile("avada-full-system-backup.json", JSON.stringify(backup, null, 2), "application/json");
    setNotice("Full system backup export ho gaya. Secrets aur WhatsApp token shamil nahi.");
  }
  async function importBackup(file: File) {
    try {
      const data = JSON.parse(await file.text()) as Record<string, unknown>;
      if (Array.isArray(data.records)) { setAll(data.records as LocalRecord[]); saveJson(RECORDS_KEY, data.records); }
      if (data.customOptions) { setCustomOptions(data.customOptions as CustomOptions); saveJson(OPTIONS_KEY, data.customOptions); }
      if (Array.isArray(data.accessGrants)) { setGrants(data.accessGrants as AccessGrant[]); saveJson(ACCESS_KEY, data.accessGrants); }
      if (Array.isArray(data.customModules)) { setCustomModules(data.customModules as CustomModule[]); saveJson(CUSTOM_MODULES_KEY, data.customModules); }
      if (Array.isArray(data.customFields)) { setCustomFields(data.customFields as CustomField[]); saveJson(CUSTOM_FIELDS_KEY, data.customFields); }
      setNotice("Backup import complete. Page refresh par nav aur dashboard update ho jayenge.");
    } catch { setNotice("Backup import fail: valid FAA backup JSON nahi hai."); }
  }
  function persistMemory(next: MemoryFact[], action: string, detail: string) {
    setMemoryFacts(next); saveJson(MEMORY_KEY, next.filter((f) => !SEED_FACTS.some((seed) => seed.id === f.id)));
    persistAll(all, action, detail);
  }
  async function refreshMemory() {
    setNotice("Memory refresh ho raha hai flyaviationtravel.com aur faatravel.vercel.app se...");
    try {
      const res = await fetch("/api/knowledge/refresh/", { method: "POST" });
      const body = await res.json();
      const stamp = body.data?.refreshedAt ?? new Date().toISOString();
      setMemoryRefresh(stamp); saveJson(MEMORY_REFRESH_KEY, stamp);
      persistAll(all, "memory.refreshed", body.message ?? "Memory refresh");
      setNotice(body.message ?? "Memory refresh complete.");
    } catch { setNotice("Memory refresh fail, purani memory waisi ki waisi hai."); }
  }
  function saveFact() {
    if (factForm.fact.trim().length < 10) { setNotice("Fact kam az kam 10 characters ka likhein, source ke saath."); return; }
    const now = new Date().toISOString().slice(0, 10);
    if (editingFact) {
      persistMemory(memoryFacts.map((f) => f.id === editingFact ? { ...f, ...factForm, fetchedAt: now } : f), "memory.fact_edited", factForm.fact.slice(0, 80));
      setNotice("Memory fact update ho gaya.");
    } else {
      const fact: MemoryFact = { id: `manual-${Date.now()}`, ...factForm, fetchedAt: now };
      persistMemory(mergeFacts(memoryFacts, [fact]), "memory.fact_added", fact.fact.slice(0, 80));
      setNotice("Memory fact add ho gaya, assistant ab isay source ke saath use karega.");
    }
    setEditingFact(null); setFactForm({ topic: "company", fact: "", source: "Manual owner fact", sourceUrl: "" });
  }
  function saveWhatsApp() {
    const errs = validateWhatsAppConnection(waForm);
    if (Object.keys(errs).length) { setWaNotice(Object.values(errs).join(" ")); return; }
    const conn: WhatsAppConnection = { ...waForm, savedAt: new Date().toISOString() };
    setWaConn(conn); saveJson(WHATSAPP_KEY, conn);
    persistAll(all, "whatsapp.setup_saved", `${conn.number} via ${conn.method} (token not logged)`);
    setWaNotice("Setup saved in this browser only. Status: Setup saved, Not connected. Access token kabhi export, audit ya server par nahi bheja gaya. Real connection Meta validation ke baad hi hoga.");
  }
  async function testWhatsApp() {
    try {
      const res = await fetch("/api/whatsapp/webhook/", { headers: { accept: "application/json" } });
      const body = await res.json();
      setWaNotice(`Test result: Not connected. ${body.message ?? "Webhook not configured."} Koi sync fake nahi dikhaya gaya.`);
    } catch { setWaNotice("Test result: Not connected. Webhook check fail hua, koi sync claim nahi."); }
  }
  function disconnectWhatsApp() {
    if (!window.confirm("WhatsApp setup remove kar dein? Saved number aur token is browser se delete ho jayenge.")) return;
    setWaConn(null); saveJson(WHATSAPP_KEY, null);
    setWaForm({ number: "", displayName: "", branch: "", employee: "", employeeRole: "", method: "Official WhatsApp Business Platform API", phoneNumberId: "", wabaId: "", accessToken: "", verifyToken: "" });
    persistAll(all, "whatsapp.setup_removed", "WhatsApp setup removed (token not logged)");
    setWaNotice("WhatsApp setup removed. Status: Not connected.");
  }
  async function checkAiStatus() {
    try {
      const res = await fetch("/api/ai/analyze/", { headers: { accept: "application/json" } });
      const body = await res.json();
      setAiStatus(body.data?.connected ? "Gemini Connected (server key configured, key kabhi show nahi hoti)." : "Gemini Not connected. Vercel server environment mein GEMINI_API_KEY ya GOOGLE_AI_STUDIO_API_KEY set karein. Key chat mein kabhi na bhejein.");
    } catch { setAiStatus("Gemini status check fail. Local analysis available hai."); }
  }
  async function runAiAnalysis() {
    const q = aiQuestion.trim() || "Aaj ki complete company report aur analysis do";
    setAiBusy(true); setAiAnswer("");
    const summary = buildAnalysisSummary(all);
    try {
      const res = await fetch("/api/ai/analyze/", { method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ question: q, summary, model: aiModel }) });
      const body = await res.json();
      const answer = body.data?.answer ?? body.message ?? "Analysis unavailable.";
      setAiAnswer(body.data?.ok ? answer : `${answer}\n\nLocal analysis: ${assistantLocalAnswer(null, "Company", all) ?? "Abhi entered records nahi hain, pehle records add ya import karein."}\nRecords analyzed: ${summary.recordsAnalyzed}. Missing sources: ${summary.missingSources.join(", ")}.`);
      persistAll(all, "ai.analysis_run", `Gemini analysis run, records analyzed ${summary.recordsAnalyzed}, ok ${Boolean(body.data?.ok)} (prompt secrets not logged)`);
    } catch {
      setAiAnswer(`Gemini request fail. Local analysis: ${assistantLocalAnswer(null, "Company", all) ?? "Entered records nahi hain."}`);
    } finally { setAiBusy(false); }
  }
  async function importFile(file: File) {
    const text = await file.text();
    const format = file.name.toLowerCase().endsWith(".json") ? "json" : "csv";
    try {
      const { records, skipped } = importRecords(text, format, slug, new Date().toISOString());
      const ids = new Set(all.map((r) => r.id));
      const fresh = records.filter((r) => !ids.has(r.id));
      persistAll([...fresh, ...all], "records.imported", `${fresh.length} imported, ${skipped} skipped`);
      setNotice(`Import complete: ${fresh.length} records added, ${skipped} skipped (invalid), ${records.length - fresh.length} duplicates ignored.`);
    } catch { setNotice("Import failed: file is not valid CSV or JSON records."); }
  }
  async function checkApi() {
    setApiState("loading"); setApiMessage("");
    try {
      const res = await fetch(`/api/${slug}/`, { headers: { accept: "application/json" } });
      const body = await res.json();
      setApiState("done");
      setApiMessage(`${body.status}: ${body.message} Source: ${body.source}. Last sync: ${body.lastSync}.`);
    } catch { setApiState("error"); setApiMessage("API check failed in this browser. The module workspace itself is working; try again."); }
  }
  function makeReport() {
    const scoped = slug === "reports" || slug === "intelligence" ? all : mine;
    const text = generateReport(reportType, scoped, new Date().toLocaleString());
    setReportText(text);
    persistAll(all, "report.generated", reportType);
  }
  function addRule(e: React.FormEvent) {
    e.preventDefault();
    if (ruleForm.name.trim().length < 3) { setNotice("Rule name needs at least 3 characters."); return; }
    const next = [{ id: String(Date.now()), ...ruleForm, active: true }, ...rules];
    setRules(next); saveJson(RULES_KEY, next);
    setRuleForm({ name: "", module: "leads", status: "New", action: "task" });
    setNotice("Automation rule saved locally. Run it below to execute on entered records.");
  }
  function executeRules() {
    const results = runAutomation(rules, all);
    const now = new Date().toISOString();
    const created: LocalRecord[] = [];
    const log: string[] = [];
    for (const res of results) {
      log.push(`${res.rule}: ${res.matched} matching entered records, ${res.created.length} actions created.`);
      for (const c of res.created) created.push({ id: `${Date.now()}-${created.length}`, module: c.module, title: c.title, detail: `Created by automation rule "${res.rule}" from entered local records.`, status: "Open", owner: "", branch: "", value: null, createdAt: now, updatedAt: now });
    }
    if (!results.length) log.push("No active rules. Add a rule first.");
    setRunLog(log);
    if (created.length) persistAll([...created, ...all], "automation.ran", log.join(" "));
  }

  const accessPanel = (
    <div className="space-y-4">
      <div>
        <h3 className="font-extrabold">Give Access, kisi bhi single cheez ka</h3>
        <p className="muted mt-1 text-sm">Single module, single record, report ya dashboard view ka access dein. Email aur WhatsApp dono par invite bheja ja sakta hai. Invite link/code local generate hota hai, real email invite aur server login production auth/database credentials ke baad activate hoga, fake sent kabhi nahi dikhaya jata.</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm font-semibold">Person name<input value={grantForm.name} onChange={(e) => setGrantForm({ ...grantForm, name: e.target.value })} className={inputCls} placeholder="Full name" /></label>
        <label className="text-sm font-semibold">Email<input type="email" value={grantForm.email} onChange={(e) => setGrantForm({ ...grantForm, email: e.target.value })} className={inputCls} placeholder="person@example.com" /></label>
        <label className="text-sm font-semibold">WhatsApp number<input value={grantForm.phone} onChange={(e) => setGrantForm({ ...grantForm, phone: e.target.value })} className={inputCls} placeholder="+923001234567" /></label>
        <OptionSelect label="Role" setKey="employeeRole" presets={EMPLOYEE_ROLES} value={grantForm.role} custom={customOptions} onAddCustom={addOption}
          onChange={(v) => setGrantForm({ ...grantForm, role: v })} emptyLabel="Select role" />
        <OptionSelect label="Branch access" setKey="branch" value={grantForm.branch} custom={customOptions} onAddCustom={addOption}
          onChange={(v) => setGrantForm({ ...grantForm, branch: v })} emptyLabel="Select branch" />
        <label className="text-sm font-semibold">Access scope
          <select value={grantForm.scope} onChange={(e) => setGrantForm({ ...grantForm, scope: e.target.value as AccessGrant["scope"] })} className={inputCls} aria-label="Access scope">
            <option value="module">Single module</option><option value="record">Single record</option>
            <option value="report">Single report</option><option value="dashboard">Dashboard view</option>
          </select></label>
        <label className="text-sm font-semibold">Module / record / report name
          <input value={grantForm.scopeTitle} onChange={(e) => setGrantForm({ ...grantForm, scopeTitle: e.target.value })} className={inputCls} /></label>
        <label className="text-sm font-semibold">Permission preset
          <select value={grantForm.preset} aria-label="Permission preset" className={inputCls}
            onChange={(e) => { const preset = e.target.value as AccessPreset; setGrantForm({ ...grantForm, preset }); if (preset !== "Custom") setGrantMatrix(presetMatrix(preset)); }}>
            {["Full", "Manager", "Staff", "View only", "Custom"].map((x) => <option key={x}>{x}</option>)}
          </select></label>
        <label className="text-sm font-semibold">Expiry date (optional)
          <input type="date" value={grantForm.expiry} onChange={(e) => setGrantForm({ ...grantForm, expiry: e.target.value })} className={inputCls} /></label>
      </div>
      <details className="surface rounded-xl p-4">
        <summary className="cursor-pointer font-bold">Module permission matrix, 23 modules: view / comment / edit / export</summary>
        <div className="mt-3 max-h-80 overflow-auto">
          <table className="w-full text-left text-sm">
            <thead><tr>{["Module", "View", "Comment", "Edit", "Export"].map((c) => <th key={c} className="border-b px-2 py-1">{c}</th>)}</tr></thead>
            <tbody>{[...ACCESS_MODULES, ...customModules.map((m) => m.slug)].map((m) => (
              <tr key={m}><td className="border-b px-2 py-1 font-semibold">{m}</td>
                {(["view", "comment", "edit", "export"] as const).map((permKey) => (
                  <td key={permKey} className="border-b px-2 py-1">
                    <input type="checkbox" aria-label={`${m} ${permKey}`} checked={Boolean(grantMatrix[m]?.[permKey])}
                      onChange={(e) => { setGrantForm((f) => ({ ...f, preset: "Custom" })); setGrantMatrix({ ...grantMatrix, [m]: { ...grantMatrix[m], [permKey]: e.target.checked } }); }} />
                  </td>
                ))}
              </tr>
            ))}</tbody>
          </table>
        </div>
      </details>
      <button type="button" className={primaryCls} onClick={saveGrant}>{editingGrant ? "Save access changes" : "Give Access"}</button>
      <div>
        <h4 className="font-extrabold">Access list ({grants.length})</h4>
        {grants.length === 0 ? <p className="muted mt-2 text-sm">Abhi kisi ko access nahi diya. Upar Give Access se pehla person add karein.</p> : (
          <div className="mt-3 overflow-x-auto"><table className="w-full min-w-[820px] text-left text-sm">
            <thead><tr>{["Person", "Role / scope", "Branch", "Preset", "Expiry", "Status", "Invite", "Actions"].map((c) => <th key={c} className="border-b px-2 py-2">{c}</th>)}</tr></thead>
            <tbody>{grants.map((g) => (
              <tr key={g.id}>
                <td className="border-b px-2 py-2"><strong>{g.name}</strong><br /><span className="muted">{g.email} {g.phone}</span></td>
                <td className="border-b px-2 py-2">{g.role}<br /><span className="muted">{g.scope}: {g.scopeTitle}</span></td>
                <td className="border-b px-2 py-2">{g.branch}</td><td className="border-b px-2 py-2">{g.preset}</td>
                <td className="border-b px-2 py-2">{g.expiry || "No expiry"}</td><td className="border-b px-2 py-2">{g.status}</td>
                <td className="border-b px-2 py-2">{g.inviteCode}</td>
                <td className="border-b px-2 py-2"><div className="flex flex-wrap gap-1">
                  {g.email ? <a className={btnCls} href={mailtoInvite(g, typeof window !== "undefined" ? window.location.origin : "")}>Send by Email</a> : null}
                  {g.phone ? <a className={btnCls} target="_blank" rel="noreferrer" href={whatsappInvite(g, typeof window !== "undefined" ? window.location.origin : "")}>Send by WhatsApp</a> : null}
                  <button className={btnCls} onClick={() => { navigator.clipboard?.writeText(inviteUrl(window.location.origin, g)); setNotice("Invite link copy ho gaya, QR-ready link text ready hai."); }}>Copy invite link</button>
                  <button className={btnCls} onClick={() => { setEditingGrant(g.id); setGrantForm({ name: g.name, email: g.email, phone: g.phone, role: g.role, branch: g.branch, preset: g.preset, expiry: g.expiry, scope: g.scope ?? "module", scopeId: g.scopeId ?? "", scopeTitle: g.scopeTitle ?? "" }); setGrantMatrix(g.matrix); }}>Edit</button>
                  {g.status === "Active" ? <button className={btnCls} onClick={() => grantStatus(g, "Paused")}>Pause</button> : <button className={btnCls} onClick={() => grantStatus(g, "Active")}>Activate</button>}
                  {g.status !== "Revoked" ? <button className={btnCls} onClick={() => grantStatus(g, "Revoked")}>Revoke</button> : null}
                  <button className={btnCls} onClick={() => deleteGrant(g)}>Remove</button>
                </div></td>
              </tr>
            ))}</tbody>
          </table></div>
        )}
        <p className="muted mt-3 text-xs">Access log Audit module mein hai: har grant, change, pause, revoke aur remove recorded. Send by Email mailto draft kholta hai, Send by WhatsApp wa.me share link kholta hai, dono mein fake sent claim nahi.</p>
      </div>
    </div>
  );


  const inbox = inboxItems(all);
  const inboxPanel = (
    <div id="inbox-agent" className="mt-5 scroll-mt-24 rounded-2xl border-2 border-[#0e7490] p-5" aria-label="Inbox agent first screen">
      <h3 className="text-lg font-extrabold">Inbox Agent: WhatsApp Unread + Email Unread</h3>
      <p className="muted mt-1 text-sm">Connect WhatsApp aur Connect Email yahin pehli screen par hain. Bolain: WhatsApp unread batao, email check karo. Reply sirf aap ki approval ke baad jayega, auto-send kabhi nahi, fake unread kabhi nahi.</p>
      <p className="mt-3 rounded-xl border border-dashed p-3 text-sm font-semibold" role="status">{unreadSummary(inbox)}</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className="surface rounded-xl p-4">
          <p className="font-extrabold">Connect Email</p>
          <p className="muted mt-1 text-sm">Status: Not connected. Gmail OAuth ya IMAP server credentials ke baad real emails aayenge. Password yahan kabhi nahi likhna.</p>
          <label className="mt-2 block text-sm font-semibold">Method
            <select value={emailConnect.method} onChange={(e) => setEmailConnect({ ...emailConnect, method: e.target.value })} className={inputCls}>
              <option>Gmail OAuth</option><option>IMAP</option>
            </select></label>
          <label className="mt-2 block text-sm font-semibold">Email address
            <input value={emailConnect.email} onChange={(e) => setEmailConnect({ ...emailConnect, email: e.target.value })} className={inputCls} placeholder="company email" /></label>
          <button type="button" className={`${btnCls} mt-3`} onClick={() => setNotice("Connect Email setup note save hai. Real connection server par GMAIL_CLIENT_ID, GMAIL_CLIENT_SECRET, GMAIL_REFRESH_TOKEN ya EMAIL_IMAP_HOST, EMAIL_IMAP_USER, EMAIL_IMAP_PASSWORD set honay ke baad hoga. Abhi Not connected hai, fake email nahi dikhayenge.")}>Save email setup note</button>
        </div>
        <div className="surface rounded-xl p-4">
          <p className="font-extrabold">Unread messages ({inbox.filter((i) => i.unread).length})</p>
          {inbox.length === 0 ? <p className="muted mt-2 text-sm">Abhi koi WhatsApp ya email record nahi. Connect honay par asal msgs yahan aayenge.</p> : (
            <ul className="mt-2 space-y-2">{inbox.slice(0, 8).map((i) => (
              <li key={i.id} className="text-sm"><strong>{i.channel}: {i.sender}</strong> <span className="muted">{i.status}{i.unread ? ", Unread" : ""}{i.preview ? `, ${i.preview}` : ""}</span>
                <button type="button" className={`${btnCls} ml-2`} onClick={() => setReplyDraft({ itemId: i.id, channel: i.channel, recipient: i.sender, contact: i.contact, message: "", approved: false })}>Reply</button>
              </li>))}</ul>
          )}
        </div>
      </div>
      {replyDraft ? (
        <div className="mt-4 rounded-xl border-2 border-[#171a21] p-4" aria-label="Reply approval">
          <h4 className="font-extrabold">Reply approval</h4>
          <p className="mt-1 text-sm">Recipient: <strong>{replyDraft.recipient}</strong> ({replyDraft.channel}{replyDraft.contact ? `, ${replyDraft.contact}` : ", contact missing"})</p>
          <label className="mt-2 block text-sm font-semibold">Exact message jo jayega
            <textarea value={replyDraft.message} onChange={(e) => setReplyDraft({ ...replyDraft, message: e.target.value, approved: false })} className={inputCls} rows={3} placeholder="Apna reply yahan likhein ya voice se bol kar yahan paste karein" /></label>
          <label className="mt-2 flex items-center gap-2 text-sm font-semibold">
            <input type="checkbox" checked={replyDraft.approved} onChange={(e) => setReplyDraft({ ...replyDraft, approved: e.target.checked })} />
            Main approve karta hoon, ye exact message is recipient ko bheja jaye
          </label>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" className={primaryCls} onClick={() => {
              const check = canSendReply(replyDraft);
              if (!check.ok) { setNotice(check.reason); return; }
              window.open(replyLink(replyDraft), "_blank");
              setNotice(`${replyDraft.channel} provider khul gaya hai. Sent tab hi mana jayega jab provider confirm kare, fake sent nahi.`);
            }}>Approve aur bhejein</button>
            <button type="button" className={btnCls} onClick={() => setReplyDraft(null)}>Cancel</button>
          </div>
        </div>
      ) : null}
    </div>
  );

  return (
    <section id="workspace" className="surface scroll-mt-24 rounded-2xl p-6" aria-label={`${nav} workspace`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-extrabold">Working workspace</h2>
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Workspace tabs">
          {([["records", "Records"], ["create", editingId ? "Edit record" : "Create"], ["tools", "Tools"], ["api", "API status"]] as const).map(([t, label]) => (
            <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)}
              className={`rounded-full px-4 py-2 text-sm font-bold ${tab === t ? "bg-[#0e7490] text-white" : "surface"}`}>{label}</button>
          ))}
        </div>
      </div>
      <p className="muted mt-3 text-sm">
        Fully working in this browser: create, edit, delete, search, filter, sort, export, import, reports, automation and audit run on records you enter here.
        Connected company sources ({integrations.join(", ")}) are Not connected until credentials are provided, so external company data stays unavailable, never invented.
        {assignEmployee ? " Assigned Employee option is in Create: select an employee, or Add employee including Super Admin and GM (General Manager)." : ""}
        {slug === "employees" ? " Add employees here with role Super Admin, GM (General Manager), Manager and more." : ""}
        {slug === "security" ? " Super Admin is the top role with full permissions across All Branches. Give Access panel Tools mein hai." : ""}
        {slug === "settings" ? " Give Access and Expand System in Tools: Super Admin, GM, single module or single record, by Email or WhatsApp, custom modules and fields." : ""}
      </p>
      {(slug === "whatsapp" || slug === "communication") ? inboxPanel : null}
      {slug === "knowledge" ? (
        <div id="company-memory" className="mt-5 scroll-mt-24 rounded-2xl border-2 border-[#0e7490] p-5" aria-label="Company memory first screen">
          <h3 className="text-lg font-extrabold">Company Memory, dono sites se trained</h3>
          <p className="muted mt-1 text-sm">flyaviationtravel.com aur faatravel.vercel.app se {memoryStats(memoryFacts).total} facts, har fact source ke saath. Assistant Roman Urdu mein source cite karke jawab deta hai, invent kabhi nahi.</p>
          <p className="mt-2 text-sm font-semibold">{knowledgeAnswer("company branches services contact", memoryFacts)}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" className={primaryCls} onClick={refreshMemory}>Refresh memory from website</button>
            <button type="button" className={btnCls} onClick={() => setTab("tools")}>Saaray facts dekhein / add / edit</button>
          </div>
        </div>
      ) : null}
      {(slug === "calling" || assignEmployee) ? (
        <div className="mt-5 rounded-2xl border-2 border-[#0e7490] p-5" aria-label="Assigned employee first screen">
          <h3 className="text-lg font-extrabold">Assigned Employee: GM (General Manager) aur Super Admin included</h3>
          <p className="muted mt-1 text-sm">Har record par employee assign karein. Employee na ho to wahin Add Employee se GM, Super Admin, Manager ya koi bhi role add karke auto-select karein. Employees abhi: {employees.length}.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" className={primaryCls} onClick={() => setTab("create")}>Add record with Assigned Employee / GM</button>
            <a href="/employees/" className={btnCls}>Add Employee / GM / Super Admin</a>
          </div>
        </div>
      ) : null}
      {(slug === "settings" || slug === "security") ? (
        <div className="mt-5 rounded-2xl border-2 border-[#0e7490] p-5" aria-label="Give access first screen">
          <h3 className="text-lg font-extrabold">Give Access by Email / WhatsApp + Expand System</h3>
          <p className="muted mt-1 text-sm">Kisi khaas bande ko, kisi aik module ya record ka access dein, mail ya WhatsApp se invite bhejein, pause ya revoke karein. Custom module aur fields bhi yahin se add hote hain.</p>
          <button type="button" className={`${primaryCls} mt-3`} onClick={() => { setTab("tools"); setShowAccess(true); setNotice("Give Access aur Expand System Tools mein khul gaye hain, neeche dekhein."); }}>Give Access / Expand System kholain</button>
          {slug === "settings" ? <RecoveryCodesSettings /> : null}
          {slug === "settings" ? <CredentialCenter /> : null}
          {slug === "settings" ? <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {[["Password Protection ON/OFF status","/accounts/"],["Super Admin account","/accounts/"],["Employee accounts","/accounts/"],["Change password","/accounts/"],["MFA / Face","/accounts/"],["Sessions / Devices","/login-security/"],["Integrations","/settings/?open=tools#workspace"],["Expand System","/settings/?open=expand#workspace"],["Backup export/import","/settings/?open=tools#workspace"],["Password Protection OFF","/accounts/"]].map(([label,href])=>(
              <a key={label} href={href} className="surface rounded-xl p-3 text-sm font-extrabold text-[#0e7490]">{label}</a>))}
          </div> : null}
        </div>
      ) : null}
      <div className="mt-4 grid gap-3 sm:grid-cols-4">
        <div className="surface rounded-xl p-4"><p className="muted text-xs font-bold uppercase">Entered records</p><p className="mt-1 text-2xl font-extrabold">{kpis.total}</p></div>
        <div className="surface rounded-xl p-4"><p className="muted text-xs font-bold uppercase">Open / new</p><p className="mt-1 text-2xl font-extrabold">{(kpis.byStatus["New"] ?? 0) + (kpis.byStatus["Open"] ?? 0)}</p></div>
        <div className="surface rounded-xl p-4"><p className="muted text-xs font-bold uppercase">Completed / won</p><p className="mt-1 text-2xl font-extrabold">{(kpis.byStatus["Completed"] ?? 0) + (kpis.byStatus["Won"] ?? 0) + (kpis.byStatus["Confirmed"] ?? 0)}</p></div>
        <div className="surface rounded-xl p-4"><p className="muted text-xs font-bold uppercase">Entered value total</p><p className="mt-1 text-2xl font-extrabold">{kpis.valueCount ? kpis.valueSum : "No values"}</p></div>
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-4" aria-label="Complete data totals">
        <div className="surface rounded-xl p-4"><p className="muted text-xs font-bold uppercase">All data count</p><p className="mt-1 text-xl font-extrabold">{totals.total} records, {totals.employees} employees, {totals.branches} branches</p></div>
        <div className="surface rounded-xl p-4"><p className="muted text-xs font-bold uppercase">Value total / average</p><p className="mt-1 text-xl font-extrabold">{totals.valueCount ? `${totals.valueSum} / ${Math.round(totals.average ?? 0)}` : "No values entered"}</p></div>
        {slug === "sales" ? <>
          <div className="surface rounded-xl p-4"><p className="muted text-xs font-bold uppercase">Total sales / received</p><p className="mt-1 text-xl font-extrabold">{salesTotals.totalSales} / {salesTotals.received}</p></div>
          <div className="surface rounded-xl p-4"><p className="muted text-xs font-bold uppercase">Pending / refund / count / average</p><p className="mt-1 text-xl font-extrabold">{salesTotals.pending} / {salesTotals.refunded} / {salesTotals.count} / {salesTotals.average == null ? "No sales" : Math.round(salesTotals.average)}</p></div>
        </> : <>
          <div className="surface rounded-xl p-4"><p className="muted text-xs font-bold uppercase">Pending / unanswered</p><p className="mt-1 text-xl font-extrabold">{(totals.byStatus["New"] ?? 0) + (totals.byStatus["Open"] ?? 0) + (totals.byStatus["Follow-up due"] ?? 0)} / {totals.byStatus["Unanswered"] ?? 0}</p></div>
          <div className="surface rounded-xl p-4"><p className="muted text-xs font-bold uppercase">Trash</p><p className="mt-1 text-xl font-extrabold">{trash.length} removed</p></div>
        </>}
      </div>
      {notice ? <p className="mt-4 rounded-xl border border-dashed p-4 text-sm font-semibold" role="status">{notice}
        {lastRemoved.length ? <button className={`${btnCls} ml-3`} onClick={undoRemove}>Undo remove</button> : null}</p> : null}
      {slug === "whatsapp" ? (
        <div id="connect-whatsapp" className="mt-5 scroll-mt-24 rounded-2xl border-2 border-[#0e7490] p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div><h3 className="text-lg font-extrabold">Connect WhatsApp</h3>
              <p className="muted text-sm">Status: <strong>{whatsappStatus(waConn)}</strong>{waConn ? `, ${waConn.displayName} ${waConn.number}, ${waConn.method}` : ". Official WhatsApp Business number connect karein."}</p></div>
            <button className={primaryCls} onClick={() => setShowWa(!showWa)}>{showWa ? "Close setup" : "Connect WhatsApp"}</button>
          </div>
          {waNotice ? <p className="mt-3 rounded-xl border border-dashed p-3 text-sm font-semibold" role="status">{waNotice}</p> : null}
          {showWa ? (
            <div className="mt-4 space-y-4">
              <ol className="muted list-decimal space-y-1 pl-5 text-sm">
                <li>Meta Business Manager mein WhatsApp Business Account banayein, business number verify karein.</li>
                <li>Meta developer app mein WhatsApp product add karein, Phone Number ID aur WhatsApp Business Account ID copy karein.</li>
                <li>System user access token banayein. Token yahan sirf is browser mein save hoga, kabhi export ya audit mein nahi jayega.</li>
                <li>Webhook URL Meta mein register karein aur verify token match karein. Server par WHATSAPP_VERIFY_TOKEN, WHATSAPP_ACCESS_TOKEN, WHATSAPP_PHONE_NUMBER_ID, WHATSAPP_BUSINESS_ACCOUNT_ID set hon tabhi real connection hoga.</li>
                <li>Save connection, phir Test connection. Jab tak Meta validate na kare, status Setup saved / Not connected hi rahega, fake Connected kabhi nahi.</li>
              </ol>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="text-sm font-semibold">Business number with country code
                  <input value={waForm.number} onChange={(e) => setWaForm({ ...waForm, number: e.target.value })} className={inputCls} placeholder="+923001234567" /></label>
                <label className="text-sm font-semibold">Display name
                  <input value={waForm.displayName} onChange={(e) => setWaForm({ ...waForm, displayName: e.target.value })} className={inputCls} placeholder="Fly Aviation Travel" /></label>
                <OptionSelect label="Branch" setKey="branch" value={waForm.branch} custom={customOptions} onAddCustom={addOption}
                  onChange={(v) => setWaForm({ ...waForm, branch: v })} emptyLabel="Select branch" />
                <label className="text-sm font-semibold">Assigned Employee (Super Admin / GM included)
                  <select value={waForm.employee} aria-label="WhatsApp assigned employee" className={inputCls}
                    onChange={(e) => { const emp = employees.find((x) => x.name === e.target.value); setWaForm({ ...waForm, employee: e.target.value, employeeRole: emp?.role ?? "" }); }}>
                    <option value="">Select employee</option>
                    {employees.map((emp) => <option key={emp.id} value={emp.name}>{emp.name} ({emp.role})</option>)}
                  </select></label>
                <OptionSelect label="Connection method" setKey="connectionMethod" value={waForm.method} custom={customOptions} onAddCustom={addOption}
                  onChange={(v) => setWaForm({ ...waForm, method: v })} emptyLabel="Select method" />
                <label className="text-sm font-semibold">Phone Number ID
                  <input value={waForm.phoneNumberId} onChange={(e) => setWaForm({ ...waForm, phoneNumberId: e.target.value })} className={inputCls} placeholder="Meta Phone Number ID" /></label>
                <label className="text-sm font-semibold">WhatsApp Business Account ID
                  <input value={waForm.wabaId} onChange={(e) => setWaForm({ ...waForm, wabaId: e.target.value })} className={inputCls} placeholder="Meta WABA ID" /></label>
                <label className="text-sm font-semibold">Access token (masked, browser-local only)
                  <input type="password" autoComplete="off" value={waForm.accessToken} onChange={(e) => setWaForm({ ...waForm, accessToken: e.target.value })} className={inputCls} placeholder="Token yahan paste karein, chat mein kabhi nahi" /></label>
                <label className="text-sm font-semibold">Verify token
                  <input type="password" autoComplete="off" value={waForm.verifyToken} onChange={(e) => setWaForm({ ...waForm, verifyToken: e.target.value })} className={inputCls} placeholder="Webhook verify token" /></label>
                <div><label className="text-sm font-semibold">Webhook URL</label>
                  <div className="mt-1 flex gap-2">
                    <input readOnly value={typeof window !== "undefined" ? `${window.location.origin}/api/whatsapp/webhook/` : "/api/whatsapp/webhook/"} className="surface w-full rounded-xl px-3 py-2 text-sm" aria-label="Webhook URL" />
                    <button type="button" className={btnCls} onClick={() => { navigator.clipboard?.writeText(`${window.location.origin}/api/whatsapp/webhook/`); setWaNotice("Webhook URL copy ho gaya."); }}>Copy</button>
                  </div></div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="button" className={primaryCls} onClick={saveWhatsApp}>Save connection</button>
                <button type="button" className={btnCls} onClick={testWhatsApp}>Test connection</button>
                {waConn ? <button type="button" className={btnCls} onClick={disconnectWhatsApp}>Disconnect / Remove</button> : null}
              </div>
            </div>
          ) : null}
        </div>
      ) : null}

      {tab === "records" ? (
        <div className="mt-5">
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="text-sm font-semibold">Search records
              <input value={query} onChange={(e) => { setQuery(e.target.value); setPage(1); }} placeholder={`Search ${nav}...`} className={inputCls} /></label>
            <label className="text-sm font-semibold">Status filter
              <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }} className={inputCls}>
                <option>All statuses</option>{STATUSES.map((s) => <option key={s}>{s}</option>)}
              </select></label>
            {(assignEmployee || slug === "employees" || slug === "hr") ? (
              <label className="text-sm font-semibold">Employee filter
                <select value={employeeFilter} onChange={(e) => { setEmployeeFilter(e.target.value); setPage(1); }} className={inputCls} aria-label="Employee filter">
                  <option>All employees</option>
                  {employees.map((emp) => <option key={emp.id} value={emp.name}>{emp.name} ({emp.role})</option>)}
                </select></label>
            ) : null}
            <label className="text-sm font-semibold">Sort
              <select value={sort} onChange={(e) => setSort(e.target.value)} className={inputCls}>
                <option value="newest">Newest first</option><option value="oldest">Oldest first</option>
                <option value="title">Title A to Z</option><option value="value-desc">Value high to low</option><option value="value-asc">Value low to high</option>
              </select></label>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <label className="text-sm font-semibold">Branch filter
              <select value={branchFilter} onChange={(e) => setBranchFilter(e.target.value)} className={inputCls} aria-label="Branch filter">
                <option>All branches</option>{mergeOptions(OPTION_SETS.branch, customOptions.branch).map((b) => <option key={b}>{b}</option>)}
                {[...new Set(mine.map((r) => r.branch).filter(Boolean))].filter((b) => !mergeOptions(OPTION_SETS.branch, customOptions.branch).includes(b)).map((b) => <option key={b}>{b}</option>)}
              </select></label>
            <label className="text-sm font-semibold">Service / category filter
              <select value={serviceFilter} onChange={(e) => setServiceFilter(e.target.value)} className={inputCls} aria-label="Service filter">
                <option>All services</option>{mergeOptions(OPTION_SETS.service, customOptions.service).map((b) => <option key={b}>{b}</option>)}
              </select></label>
            <label className="text-sm font-semibold">Payment status filter
              <select value={paymentFilter} onChange={(e) => setPaymentFilter(e.target.value)} className={inputCls} aria-label="Payment status filter">
                <option>All payment statuses</option>{mergeOptions(OPTION_SETS.paymentStatus, customOptions.paymentStatus).map((b) => <option key={b}>{b}</option>)}
              </select></label>
            <label className="text-sm font-semibold">Date from<input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className={inputCls} /></label>
            <label className="text-sm font-semibold">Date to<input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className={inputCls} /></label>
            <label className="text-sm font-semibold">Show
              <select value={pageSize} onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1); }} className={inputCls} aria-label="Records per page">
                <option value={10}>10 per page</option><option value={25}>25 per page</option><option value={50}>50 per page</option><option value={0}>Show all</option>
              </select></label>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button className={primaryCls} onClick={() => setTab("create")}>{ADD_PERSON_LABEL[slug] ?? "+ Add Record"}</button>
            <button className={btnCls} onClick={() => setShowTrash(!showTrash)}>{showTrash ? "Hide Trash" : `Trash (${trash.length})`}</button>
            {selected.length ? <button className={btnCls} onClick={() => removeMany(visible.filter((r) => selected.includes(r.id)))}>Remove selected ({selected.length})</button> : null}
            <button className={btnCls} onClick={() => downloadFile(`${slug}-records.csv`, recordsToCsv(visible), "text/csv")}>Export CSV ({visible.length})</button>
            <button className={btnCls} onClick={() => downloadFile(`${slug}-records.json`, JSON.stringify(visible, null, 2), "application/json")}>Export JSON</button>
            <label className={`${btnCls} cursor-pointer`}>Import CSV or JSON
              <input type="file" accept=".csv,.json" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) importFile(f); e.target.value = ""; }} /></label>
            <span className="muted text-sm">Showing {pageItems.length} of {visible.length} entered records. Page {safePage} of {pages}.</span>
            <button className={btnCls} disabled={safePage <= 1} onClick={() => setPage(safePage - 1)}>Previous</button>
            <button className={btnCls} disabled={safePage >= pages} onClick={() => setPage(safePage + 1)}>Next</button>
          </div>
          {visible.length === 0 ? (
            <p className="muted mt-5 rounded-xl border border-dashed p-5 text-center text-sm">
              {slug === "sales" ? "No sales data yet. Add a sale or Import CSV/JSON. Automatic sales data ke liye CRM/website connect karein. Koi sales figure invent nahi ki gayi." :
              `No entered records${query || statusFilter !== "All statuses" ? " match this search and filter" : " yet in this module"}. Use ${ADD_PERSON_LABEL[slug] ?? "Create"} to add a real record, or Import CSV/JSON. Connected company records appear only after ${integrations.join(", ")} connect.`}
            </p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead><tr>{["Select", "Title / Customer", "Status", "Employee", "Branch", "Service", "Payment", "Amount", "Date", "Actions"].map((c) => <th key={c} className="border-b px-3 py-2 font-extrabold">{c}</th>)}</tr></thead>
                <tbody>
                  {pageItems.map((r) => (
                    <tr key={r.id}>
                      <td className="border-b px-3 py-3"><input type="checkbox" aria-label={`Select ${r.title}`} checked={selected.includes(r.id)}
                        onChange={(e) => setSelected(e.target.checked ? [...selected, r.id] : selected.filter((x) => x !== r.id))} /></td>
                      <td className="border-b px-3 py-3"><strong>{r.title}</strong><br /><span className="muted">{r.detail}{r.phone ? ` | ${r.phone}` : ""}{r.email ? ` | ${r.email}` : ""}</span></td>
                      <td className="border-b px-3 py-3">{r.status}{r.outcome ? <><br /><span className="muted">{r.outcome}</span></> : null}</td>
                      <td className="border-b px-3 py-3">{(r.employee || r.owner) ? `${r.employee || r.owner}${r.employeeRole ? ` (${r.employeeRole})` : ""}` : "Unassigned"}</td>
                      <td className="border-b px-3 py-3">{r.branch || "Not set"}</td>
                      <td className="border-b px-3 py-3">{r.service || "Not set"}</td>
                      <td className="border-b px-3 py-3">{r.paymentStatus || "Not set"}{r.paymentMethod ? <><br /><span className="muted">{r.paymentMethod}</span></> : null}</td>
                      <td className="border-b px-3 py-3">{r.value == null ? "No value" : `${r.currency || "PKR"} ${r.value}`}</td>
                      <td className="border-b px-3 py-3">{new Date(r.createdAt).toLocaleDateString()}</td>
                      <td className="border-b px-3 py-3"><div className="flex gap-2">
                        <button className={btnCls} onClick={() => startEdit(r)}>Edit</button>
                        <button className={btnCls} onClick={() => shareRecord(r)}>Share / Give Access</button>
                        <button className={btnCls} onClick={() => remove(r)}>Remove</button>
                      </div></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : null}

      {showAccess && tab === "records" ? <div className="mt-6 rounded-2xl border-2 border-[#0e7490] p-5">{accessPanel}</div> : null}
      {tab === "records" && showTrash ? (
        <div className="mt-6">
          <h3 className="font-extrabold">Trash, removed records ({trash.length})</h3>
          {trash.length === 0 ? <p className="muted mt-2 text-sm">Trash khaali hai. Removed records yahan aayenge, Restore ya permanent delete ke saath.</p> : (
            <ul className="mt-3 space-y-2">{trash.map((r) => (
              <li key={r.id} className="surface flex flex-wrap items-center justify-between gap-2 rounded-xl px-4 py-3 text-sm">
                <span><strong>{r.title}</strong> <span className="muted">{r.status} | removed {r.deletedAt ? new Date(r.deletedAt).toLocaleString() : ""}</span></span>
                <span className="flex gap-2">
                  <button className={btnCls} onClick={() => restoreOne(r)}>Restore</button>
                  <button className={btnCls} onClick={() => deleteForever(r)}>Delete permanently</button>
                </span>
              </li>))}</ul>
          )}
        </div>
      ) : null}

      {tab === "create" ? (
        <form onSubmit={submit} className="mt-5 space-y-4" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label className="text-sm font-semibold" htmlFor={`${slug}-title`}>{slug === "employees" ? "Employee name" : "Title"}</label>
              <input id={`${slug}-title`} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className={inputCls} placeholder={slug === "employees" ? "Employee full name" : `New ${nav} record title`} />
              {errors.title ? <p className="mt-1 text-sm font-semibold text-[#0e7490]">{errors.title}</p> : null}</div>
            <OptionSelect label={slug === "bookings" ? "Booking status" : slug === "hr" ? "Attendance status" : "Status"} setKey="status" presets={statusPresets}
              value={form.status} custom={customOptions} onAddCustom={addOption}
              onChange={(v) => setForm({ ...form, status: v })} emptyLabel="Select status" />
            {slug === "employees" ? (
              <>
                <OptionSelect label="Role (Super Admin / GM included)" setKey="employeeRole" presets={EMPLOYEE_ROLES}
                  value={form.employeeRole} custom={customOptions} onAddCustom={addOption}
                  onChange={(v) => setForm({ ...form, employeeRole: v })} emptyLabel="Select role" />
                <div><label className="text-sm font-semibold" htmlFor="employee-email">Email (optional)</label>
                  <input id="employee-email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={inputCls} placeholder="employee@company.com" /></div>
              </>
            ) : null}
            {assignEmployee ? (
              <div className="sm:col-span-2">
                <label className="text-sm font-semibold">Assigned Employee
                  <select value={form.employee} aria-label="Assigned Employee" className={inputCls}
                    onChange={(e) => { const emp = employees.find((x) => x.name === e.target.value); setForm({ ...form, employee: e.target.value, employeeRole: emp?.role ?? "", owner: e.target.value }); }}>
                    <option value="">Select employee</option>
                    {employees.map((emp) => <option key={emp.id} value={emp.name}>{emp.name} ({emp.role}){emp.branch ? `, ${emp.branch}` : ""}</option>)}
                    {form.employee && !employees.some((x) => x.name === form.employee) ? <option value={form.employee}>{form.employee}{form.employeeRole ? ` (${form.employeeRole})` : ""}</option> : null}
                  </select></label>
                {employees.length === 0 ? <p className="muted mt-1 text-sm">No employees yet. Add employee below, Super Admin and GM (General Manager) roles available. No fake employees are seeded.</p> : null}
                {form.employeeRole ? <p className="muted mt-1 text-sm">Role: {form.employeeRole}</p> : null}
                <button type="button" className="mt-2 text-sm font-bold text-[#0e7490]" onClick={() => setShowAddEmployee(!showAddEmployee)}>+ Add employee</button>
                {showAddEmployee ? (
                  <div className="surface mt-3 space-y-3 rounded-xl p-4">
                    <h3 className="font-extrabold">Add employee</h3>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div><label className="text-sm font-semibold">Employee name
                        <input value={empForm.name} onChange={(e) => setEmpForm({ ...empForm, name: e.target.value })} className={inputCls} placeholder="Full name" /></label>
                        {empErrors.name ? <p className="mt-1 text-sm font-semibold text-[#0e7490]">{empErrors.name}</p> : null}</div>
                      <OptionSelect label="Role" setKey="employeeRole" presets={EMPLOYEE_ROLES} value={empForm.role} custom={customOptions} onAddCustom={addOption}
                        onChange={(v) => setEmpForm({ ...empForm, role: v })} emptyLabel="Select role" />
                      <OptionSelect label="Branch" setKey="branch" value={empForm.branch} custom={customOptions} onAddCustom={addOption}
                        onChange={(v) => setEmpForm({ ...empForm, branch: v })} emptyLabel="Select branch (optional)" />
                      <OptionSelect label="Department" setKey="department" value={empForm.department} custom={customOptions} onAddCustom={addOption}
                        onChange={(v) => setEmpForm({ ...empForm, department: v })} emptyLabel="Select department (optional)" />
                    </div>
                    <div className="flex gap-2">
                      <button type="button" className={primaryCls} onClick={() => saveEmployee(false)}>Save employee and select</button>
                      <button type="button" className={btnCls} onClick={() => setShowAddEmployee(false)}>Cancel</button>
                    </div>
                    <p className="muted text-xs">Saved into Employees records in this browser, labelled local workspace data.</p>
                  </div>
                ) : null}
              </div>
            ) : slug !== "employees" ? (
              <div><label className="text-sm font-semibold" htmlFor={`${slug}-owner`}>Owner / assigned to</label>
                <input id={`${slug}-owner`} value={form.owner} onChange={(e) => setForm({ ...form, owner: e.target.value })} className={inputCls} placeholder="Employee name" /></div>
            ) : null}
            <OptionSelect label="Branch" setKey="branch" value={form.branch} custom={customOptions} onAddCustom={addOption}
              onChange={(v) => setForm({ ...form, branch: v })} emptyLabel="Select branch" />
            {optionFields.map((f) => (
              <OptionSelect key={f.key} label={f.label} setKey={f.set} value={String(form[f.key as keyof typeof form] ?? "")}
                custom={customOptions} onAddCustom={addOption}
                onChange={(v) => setForm({ ...form, [f.key]: v })} />
            ))}
            {customFields.filter((f) => f.module === slug).map((f) => (
              <div key={f.id}><label className="text-sm font-semibold">{f.label} (custom field)
                {f.type === "select" || f.type === "status" ? (
                  <select value={customValues[f.label] ?? ""} onChange={(e) => setCustomValues({ ...customValues, [f.label]: e.target.value })} className={inputCls} aria-label={f.label}>
                    <option value="">Select {f.label}</option>
                    {(f.options.length ? f.options : STATUSES).map((o) => <option key={o}>{o}</option>)}
                  </select>
                ) : f.type === "employee" ? (
                  <select value={customValues[f.label] ?? ""} onChange={(e) => setCustomValues({ ...customValues, [f.label]: e.target.value })} className={inputCls} aria-label={f.label}>
                    <option value="">Select employee</option>
                    {employees.map((emp) => <option key={emp.id} value={emp.name}>{emp.name} ({emp.role})</option>)}
                  </select>
                ) : (
                  <input type={f.type === "number" ? "number" : f.type === "date" ? "date" : "text"} value={customValues[f.label] ?? ""}
                    onChange={(e) => setCustomValues({ ...customValues, [f.label]: e.target.value })} className={inputCls} placeholder={f.label} />
                )}</label></div>
            ))}
            <div><label className="text-sm font-semibold">Phone (optional, duplicate check)
              <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className={inputCls} placeholder="+923001234567" /></label></div>
            {slug !== "employees" ? <div><label className="text-sm font-semibold">Email (optional, duplicate check)
              <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={inputCls} placeholder="name@example.com" /></label></div> : null}
            <div><label className="text-sm font-semibold" htmlFor={`${slug}-value`}>{slug === "sales" ? "Amount" : "Value (amount, count, optional)"}</label>
              <input id={`${slug}-value`} value={form.value} onChange={(e) => setForm({ ...form, value: e.target.value })} className={inputCls} placeholder="e.g. 50000" inputMode="decimal" />
              {errors.value ? <p className="mt-1 text-sm font-semibold text-[#0e7490]">{errors.value}</p> : null}</div>
          </div>
          <div><label className="text-sm font-semibold" htmlFor={`${slug}-detail`}>Detail</label>
            <textarea id={`${slug}-detail`} value={form.detail} onChange={(e) => setForm({ ...form, detail: e.target.value })} rows={4} className={inputCls} placeholder="Describe the record. No secrets." />
            {errors.detail ? <p className="mt-1 text-sm font-semibold text-[#0e7490]">{errors.detail}</p> : null}</div>
          <div className="flex gap-2">
            <button type="submit" className={primaryCls}>{editingId ? "Save changes" : "Save record"}</button>
            {editingId ? <button type="button" className={btnCls} onClick={() => { setEditingId(null); setForm(emptyForm); }}>Cancel edit</button> : null}
          </div>
          <p className="muted text-xs">Saved durably in this browser and labelled local workspace data. Database persistence for the whole company activates with DATABASE_URL.</p>
        </form>
      ) : null}

      {tab === "tools" ? (
        <div className="mt-5 space-y-8">
          {(slug === "reports" || slug === "intelligence") ? (
            <div className="space-y-8">
              <div>
                <h3 className="font-extrabold">Gemini AI data analysis</h3>
                <p className="muted mt-1 text-sm">English ya Roman Urdu mein poochain. Governed aggregates (counts, totals, trends, top employee/branch/service, pending/unanswered) server se Gemini ko jate hain, phone/email/token kabhi nahi. Jawab mein Verified data, Calculated metrics, AI interpretation, Prediction aur Recommendation alag honge. Key na ho to honest local analysis milega.</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <input value={aiQuestion} onChange={(e) => setAiQuestion(e.target.value)} placeholder="Sales kam kyun hui? Employee report do" className="surface min-w-64 flex-1 rounded-xl px-4 py-3" aria-label="AI analysis question" />
                  <select value={aiModel} onChange={(e) => setAiModel(e.target.value)} className="surface rounded-xl px-4 py-3" aria-label="Gemini model">
                    <option value="gemini-2.5-flash">gemini-2.5-flash</option><option value="gemini-2.5-pro">gemini-2.5-pro</option><option value="gemini-2.0-flash">gemini-2.0-flash</option>
                  </select>
                  <button type="button" className={primaryCls} disabled={aiBusy} onClick={runAiAnalysis}>{aiBusy ? "Analyzing..." : "Analyze with Gemini"}</button>
                </div>
                {aiAnswer ? <pre className="surface mt-4 whitespace-pre-wrap rounded-xl p-4 text-sm">{aiAnswer}</pre> : null}
              </div>
              <div>
              <h3 className="font-extrabold">Generate a report from entered records</h3>
              <div className="mt-3 flex flex-wrap gap-2">
                <select value={reportType} onChange={(e) => setReportType(e.target.value)} className="surface rounded-xl px-4 py-3" aria-label="Report type">
                  {REPORT_TYPES.map((r) => <option key={r}>{r}</option>)}</select>
                <button className={primaryCls} onClick={makeReport}>Generate report</button>
                {reportText ? <button className={btnCls} onClick={() => downloadFile(`${reportType.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.txt`, reportText, "text/plain")}>Download report</button> : null}
                {reportText ? <button className={btnCls} onClick={() => window.print()}>Print</button> : null}
              </div>
              {reportText ? <pre className="surface mt-4 whitespace-pre-wrap rounded-xl p-4 text-sm">{reportText}</pre> : null}
              <p className="muted mt-3 text-sm">Conversion from entered records: {rate((computeKpis(all).byStatus["Won"] ?? 0) + (computeKpis(all).byStatus["Confirmed"] ?? 0) + (computeKpis(all).byStatus["Completed"] ?? 0), all.length)}.</p>
              </div>
            </div>
          ) : null}

          {slug === "automation" ? (
            <div>
              <h3 className="font-extrabold">Automation rules, executed on entered records</h3>
              <form onSubmit={addRule} className="mt-3 grid gap-3 sm:grid-cols-2">
                <label className="text-sm font-semibold">Rule name<input value={ruleForm.name} onChange={(e) => setRuleForm({ ...ruleForm, name: e.target.value })} className={inputCls} placeholder="e.g. New lead follow-up" /></label>
                <label className="text-sm font-semibold">When module
                  <select value={ruleForm.module} onChange={(e) => setRuleForm({ ...ruleForm, module: e.target.value })} className={inputCls}>
                    {MODULES.map((m) => <option key={m.slug} value={m.slug}>{m.nav}</option>)}</select></label>
                <label className="text-sm font-semibold">Has status
                  <select value={ruleForm.status} onChange={(e) => setRuleForm({ ...ruleForm, status: e.target.value })} className={inputCls}>
                    {STATUSES.map((s) => <option key={s}>{s}</option>)}</select></label>
                <label className="text-sm font-semibold">Then create
                  <select value={ruleForm.action} onChange={(e) => setRuleForm({ ...ruleForm, action: e.target.value as "task" | "notification" })} className={inputCls}>
                    <option value="task">Follow-up task</option><option value="notification">Alert notification</option></select></label>
                <button type="submit" className={primaryCls}>Save rule</button>
              </form>
              <ul className="mt-4 space-y-2">
                {rules.map((r) => (
                  <li key={r.id} className="surface flex flex-wrap items-center justify-between gap-2 rounded-xl px-4 py-3 text-sm">
                    <span><strong>{r.name}</strong>: when {r.module} is {r.status}, create {r.action}. {r.active ? "Active" : "Paused"}</span>
                    <span className="flex gap-2">
                      <button className={btnCls} onClick={() => { const next = rules.map((x) => x.id === r.id ? { ...x, active: !x.active } : x); setRules(next); saveJson(RULES_KEY, next); }}>{r.active ? "Pause" : "Activate"}</button>
                      <button className={btnCls} onClick={() => { const next = rules.filter((x) => x.id !== r.id); setRules(next); saveJson(RULES_KEY, next); }}>Delete</button>
                    </span>
                  </li>
                ))}
              </ul>
              <button className={`${primaryCls} mt-4`} onClick={executeRules}>Run active rules now</button>
              {runLog.length ? <ul className="mt-3 space-y-1 text-sm font-semibold">{runLog.map((l) => <li key={l}>{l}</li>)}</ul> : null}
              <p className="muted mt-2 text-xs">Scheduled and delayed execution needs Redis. Manual execution above is real and logged in Audit.</p>
            </div>
          ) : null}

          {slug === "notifications" ? (
            <div>
              <h3 className="font-extrabold">Notifications from entered records ({notifications.length} unread)</h3>
              {notifications.length === 0 ? <p className="muted mt-3 text-sm">No unread notifications. New, Open, Unanswered and Follow-up due records create notifications here automatically.</p> : (
                <ul className="mt-3 space-y-2">{notifications.map((n) => (
                  <li key={n.id} className="surface flex flex-wrap items-center justify-between gap-2 rounded-xl px-4 py-3 text-sm">
                    <span><strong>{n.priority}</strong>: {n.text} <span className="muted">({n.module})</span></span>
                    <button className={btnCls} onClick={() => { const next = [...readIds, n.id]; setReadIds(next); saveJson(READ_KEY, next); }}>Mark read</button>
                  </li>))}</ul>
              )}
            </div>
          ) : null}

          {slug === "search" ? (
            <div>
              <h3 className="font-extrabold">Global search across all entered records ({all.length})</h3>
              <input value={globalQuery} onChange={(e) => setGlobalQuery(e.target.value)} placeholder="Search every module..." className={inputCls} aria-label="Global search" />
              <ul className="mt-3 space-y-2">
                {globalSearch(all, globalQuery).slice(0, 50).map((r) => (
                  <li key={r.id} className="surface rounded-xl px-4 py-3 text-sm"><strong>{r.title}</strong> <span className="muted">{r.module} | {r.status} | {r.owner || "Unassigned"}</span><br /><span className="muted">{r.detail}</span></li>
                ))}
              </ul>
              {globalQuery && globalSearch(all, globalQuery).length === 0 ? <p className="muted mt-3 text-sm">No entered records match. Connected database search activates with DATABASE_URL.</p> : null}
            </div>
          ) : null}

          {slug === "audit" ? (
            <div>
              <h3 className="font-extrabold">Audit log of local actions ({audit.length})</h3>
              <button className={`${btnCls} mt-3`} onClick={() => downloadFile("faa-audit-log.csv", ["at,actor,action,module,detail", ...audit.map((a) => [a.at, a.actor, a.action, a.module, `"${a.detail.replace(/"/g, '""')}"`].join(","))].join("\n"), "text/csv")}>Export audit CSV</button>
              <ul className="mt-3 space-y-2">{audit.slice(0, 50).map((a) => (
                <li key={a.id} className="surface rounded-xl px-4 py-3 text-sm"><strong>{a.action}</strong> in {a.module}: {a.detail}<br /><span className="muted">{new Date(a.at).toLocaleString()} by {a.actor}</span></li>
              ))}</ul>
              {audit.length === 0 ? <p className="muted mt-3 text-sm">No local actions yet. Create, edit, import, report and automation actions are logged here.</p> : null}
            </div>
          ) : null}

          {slug === "security" ? (
            <div>
              <h3 className="font-extrabold">Role and permission explorer</h3>
              <label className="mt-3 block text-sm font-semibold">Role
                <select value={role} onChange={(e) => setRole(e.target.value)} className={inputCls}>
                  {Object.keys(ROLE_PERMISSIONS).map((r) => <option key={r} value={r}>{r === "super_admin" ? "Super Admin (top role)" : r.replace(/_/g, " ")}</option>)}
                </select></label>
              <p className="muted mt-3 text-sm">Permissions for {role === "super_admin" ? "Super Admin" : role.replace(/_/g, " ")}: {ROLE_PERMISSIONS[role as keyof typeof ROLE_PERMISSIONS].join(", ")}.</p>
              {role === "super_admin" ? <p className="mt-2 text-sm font-semibold">Super Admin: full permissions, All Branches, settings, security, audit aur approvals. Local workspace role until production auth credentials connect, real server auth claim nahi.</p> : null}
<p className="muted mt-2 text-sm">Add User: Settings Tools mein Super Admin ya koi bhi role add karein, ya Employees module mein Add Employee.</p>
              <div className="mt-6">{accessPanel}</div>
              <p className="muted mt-1 text-sm">Production login, MFA and server enforcement need AUTH_SECRET, AUTH_URL and the confirmed user list from Tahir. Nothing here grants access.</p>
            </div>
          ) : null}

          {slug === "settings" ? (
            <div className="space-y-8">
              <div>
                <h3 className="font-extrabold">Add User / Super Admin</h3>
                <p className="muted mt-1 text-sm">Super Admin top role hai, All Branches. Ye local workspace role hai jab tak production auth credentials connect na hon, real server auth claim nahi. Add karne par audit log entry banti hai aur user Employees mein show hota hai.</p>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <label className="text-sm font-semibold">Name<input value={adminForm.name} onChange={(e) => setAdminForm({ ...adminForm, name: e.target.value })} className={inputCls} placeholder="Full name" /></label>
                  <label className="text-sm font-semibold">Email (optional)<input type="email" value={adminForm.email} onChange={(e) => setAdminForm({ ...adminForm, email: e.target.value })} className={inputCls} placeholder="admin@company.com" /></label>
                  <OptionSelect label="Role" setKey="employeeRole" presets={EMPLOYEE_ROLES} value={adminForm.role} custom={customOptions} onAddCustom={addOption}
                    onChange={(v) => setAdminForm({ ...adminForm, role: v })} emptyLabel="Select role" />
                  <OptionSelect label="Branch" setKey="branch" value={adminForm.branch} custom={customOptions} onAddCustom={addOption}
                    onChange={(v) => setAdminForm({ ...adminForm, branch: v })} emptyLabel="Select branch" />
                </div>
                <button type="button" className={`${primaryCls} mt-3`} onClick={() => saveEmployee(true)}>Add {adminForm.role || "User"}</button>
                <ul className="mt-4 space-y-2">{employees.map((emp) => (
                  <li key={emp.id} className="surface rounded-xl px-4 py-3 text-sm"><strong>{emp.name}</strong> ({emp.role}){emp.branch ? `, ${emp.branch}` : ""}</li>
                ))}</ul>
                {employees.length === 0 ? <p className="muted mt-2 text-sm">No users yet. Pehla Super Admin yahan add karein.</p> : null}
              </div>
              {accessPanel}
              <div>
                <h3 className="font-extrabold">Google AI Studio (Gemini) AI</h3>
                <p className="muted mt-1 text-sm">Server-only key: GEMINI_API_KEY ya GOOGLE_AI_STUDIO_API_KEY Vercel environment mein set karein. Key chat, browser ya repo mein kabhi nahi. Assistant aur Intelligence isi se data analysis karenge, governed aggregates par.</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <select value={aiModel} onChange={(e) => setAiModel(e.target.value)} className="surface rounded-xl px-4 py-3" aria-label="Gemini model">
                    <option value="gemini-2.5-flash">gemini-2.5-flash (default)</option>
                    <option value="gemini-2.5-pro">gemini-2.5-pro</option>
                    <option value="gemini-2.0-flash">gemini-2.0-flash</option>
                  </select>
                  <button type="button" className={btnCls} onClick={checkAiStatus}>Check Gemini status</button>
                </div>
                {aiStatus ? <p className="mt-3 text-sm font-semibold" role="status">{aiStatus}</p> : null}
              </div>
              <div>
                <h3 className="font-extrabold">Expand System</h3>
                <p className="muted mt-1 text-sm">System expandable hai: custom module banayein, kisi bhi module mein custom fields add karein, integration slots connect karein, full backup export/import karein. Guide: docs/EXPANSION.md, API docs: <a className="font-bold text-[#0e7490]" href="/api-docs/">/api-docs/</a></p>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <label className="text-sm font-semibold">Custom module name<input value={moduleForm.name} onChange={(e) => setModuleForm({ ...moduleForm, name: e.target.value })} className={inputCls} placeholder="Maslan: Visa Files" /></label>
                  <label className="text-sm font-semibold">Icon
                    <select value={moduleForm.icon} onChange={(e) => setModuleForm({ ...moduleForm, icon: e.target.value })} className={inputCls} aria-label="Module icon">
                      {MODULE_ICONS.map((i) => <option key={i}>{i}</option>)}
                    </select></label>
                </div>
                <button type="button" className={`${primaryCls} mt-3`} onClick={saveCustomModule}>Add custom module</button>
                <ul className="mt-3 space-y-2">{customModules.map((m) => (
                  <li key={m.slug} className="surface rounded-xl px-4 py-3 text-sm"><strong>{m.icon}: {m.name}</strong> <a className="font-bold text-[#0e7490]" href={`/custom/?slug=${m.slug}`}>Open module</a></li>
                ))}</ul>
                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  <label className="text-sm font-semibold">Field kis module mein
                    <select value={fieldForm.module} onChange={(e) => setFieldForm({ ...fieldForm, module: e.target.value })} className={inputCls} aria-label="Field module">
                      {MODULES.map((m) => <option key={m.slug} value={m.slug}>{m.nav}</option>)}
                      {customModules.map((m) => <option key={m.slug} value={m.slug}>{m.name}</option>)}
                    </select></label>
                  <label className="text-sm font-semibold">Field label<input value={fieldForm.label} onChange={(e) => setFieldForm({ ...fieldForm, label: e.target.value })} className={inputCls} placeholder="Maslan: Passport Number" /></label>
                  <label className="text-sm font-semibold">Field type
                    <select value={fieldForm.type} onChange={(e) => setFieldForm({ ...fieldForm, type: e.target.value as CustomField["type"] })} className={inputCls} aria-label="Field type">
                      {["text", "number", "date", "select", "employee", "branch", "status"].map((t) => <option key={t}>{t}</option>)}
                    </select></label>
                  <label className="text-sm font-semibold">Select options, comma separated<input value={fieldForm.options} onChange={(e) => setFieldForm({ ...fieldForm, options: e.target.value })} className={inputCls} placeholder="Option A, Option B" /></label>
                </div>
                <button type="button" className={`${btnCls} mt-3`} onClick={saveCustomField}>Add custom field</button>
                <p className="muted mt-2 text-sm">Custom fields: {customFields.length}. {customFields.map((f) => `${f.label} (${f.module}, ${f.type})`).join("; ")}</p>
                <h4 className="mt-5 font-extrabold">Integration slots</h4>
                <ul className="mt-2 space-y-2">{INTEGRATION_SLOTS.map((slot) => (
                  <li key={slot.id} className="surface rounded-xl px-4 py-3 text-sm"><strong>{slot.name}</strong>: Not connected. Server env: {slot.env.join(", ")}.
                    {slot.id === "whatsapp" ? <> <a className="font-bold text-[#0e7490]" href="/whatsapp/?open=connect#connect-whatsapp">Connect WhatsApp</a></> : null}
                    {slot.id === "llm" ? <> <button type="button" className="font-bold text-[#0e7490]" onClick={checkAiStatus}>Check Gemini status</button></> : null}
                  </li>
                ))}</ul>
                <div className="mt-5 flex flex-wrap gap-2">
                  <button type="button" className={primaryCls} onClick={exportBackup}>Export full system backup JSON</button>
                  <label className={`${btnCls} cursor-pointer`}>Import backup JSON
                    <input type="file" accept=".json" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) importBackup(f); e.target.value = ""; }} /></label>
                </div>
              </div>
              <div>
                <h3 className="font-extrabold">WhatsApp connection</h3>
                <p className="muted mt-1 text-sm">WhatsApp module mein Connect WhatsApp panel hai: number, display name, branch, assigned employee, Phone Number ID, WABA ID, token aur webhook. Status abhi: {whatsappStatus(waConn)}.</p>
                <a href="/whatsapp/?open=connect#connect-whatsapp" className="mt-2 inline-block rounded-full bg-[#0e7490] px-4 py-2 text-sm font-bold text-white">Open Connect WhatsApp</a>
                <button type="button" className={`${btnCls} ml-2 mt-2`} onClick={refreshMemory}>Refresh memory from website</button>
                <p className="muted mt-1 text-xs">Company memory flyaviationtravel.com aur faatravel.vercel.app se trained hai, Knowledge Brain mein stats aur facts hain.</p>
              </div>
              <div>
              <h3 className="font-extrabold">Exact owner actions to connect real company data</h3>
              <ul className="mt-3 space-y-2">{INTEGRATIONS.map((i) => (
                <li key={i.id} className="surface rounded-xl px-4 py-3 text-sm"><strong>{i.name}</strong>: Not connected. Tahir must provide: {i.ownerMustProvide}. Variables: {i.envVars.join(", ")}.</li>
              ))}</ul>
              </div>
            </div>
          ) : null}

          {slug === "knowledge" ? (
            <div className="space-y-5">
              <div>
                <h3 className="font-extrabold">Company Memory, trained from flyaviationtravel.com aur faatravel.vercel.app</h3>
                <p className="muted mt-1 text-sm">
                  Memory stats: {memoryStats(memoryFacts).total} facts.
                  {Object.entries(memoryStats(memoryFacts).bySource).map(([src, n]) => ` ${src}: ${n}.`).join("")}
                  {" "}Last refresh: {memoryRefresh ? new Date(memoryRefresh).toLocaleString() : `seed fetched ${memoryStats(memoryFacts).lastFetched}`}.
                  Har fact ke saath source URL aur fetched date hai, assistant Roman Urdu mein source cite karke jawab deta hai, invent kabhi nahi.
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button type="button" className={primaryCls} onClick={refreshMemory}>Refresh memory from website</button>
                  <button type="button" className={btnCls} onClick={() => downloadFile("faa-company-memory.json", JSON.stringify(memoryFacts, null, 2), "application/json")}>Export memory JSON</button>
                  <label className={`${btnCls} cursor-pointer`}>Import memory JSON
                    <input type="file" accept=".json" className="hidden" onChange={async (e) => {
                      const f = e.target.files?.[0]; if (!f) return;
                      try { const incoming = JSON.parse(await f.text()) as MemoryFact[]; persistMemory(mergeFacts(memoryFacts, incoming), "memory.imported", `${incoming.length} facts imported`); setNotice("Memory import complete, duplicates merge ho gaye."); }
                      catch { setNotice("Memory import fail: valid JSON nahi."); }
                      e.target.value = "";
                    }} /></label>
                </div>
                <p className="mt-3 text-sm font-semibold">{knowledgeAnswer("company branches services contact", memoryFacts)}</p>
              </div>
              {findConflicts(memoryFacts).map((c) => (
                <div key={c.topic} className="rounded-xl border border-dashed p-4">
                  <h4 className="font-extrabold">Conflict side by side: {c.topic}</h4>
                  <ul className="mt-2 space-y-1 text-sm">{c.facts.map((f) => <li key={f.id}>{f.fact} <span className="muted">({f.source}, {f.sourceUrl}, {f.fetchedAt})</span></li>)}</ul>
                </div>
              ))}
              <div>
                <h4 className="font-extrabold">{editingFact ? "Edit memory fact" : "Add memory fact manually"}</h4>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <label className="text-sm font-semibold">Topic<input value={factForm.topic} onChange={(e) => setFactForm({ ...factForm, topic: e.target.value })} className={inputCls} /></label>
                  <label className="text-sm font-semibold">Source<input value={factForm.source} onChange={(e) => setFactForm({ ...factForm, source: e.target.value })} className={inputCls} /></label>
                  <label className="text-sm font-semibold">Source URL<input value={factForm.sourceUrl} onChange={(e) => setFactForm({ ...factForm, sourceUrl: e.target.value })} className={inputCls} placeholder="https://flyaviationtravel.com/..." /></label>
                  <label className="text-sm font-semibold">Fact<input value={factForm.fact} onChange={(e) => setFactForm({ ...factForm, fact: e.target.value })} className={inputCls} placeholder="Verified fact, apne alfaaz mein" /></label>
                </div>
                <button type="button" className={`${primaryCls} mt-3`} onClick={saveFact}>{editingFact ? "Save fact" : "Add fact to memory"}</button>
              </div>
              <ul className="space-y-2">{memoryFacts.map((f) => (
                <li key={f.id} className="surface rounded-xl px-4 py-3 text-sm">
                  <strong>{f.topic}</strong>: {f.fact}<br />
                  <span className="muted">Source: {f.source}, {f.sourceUrl}, fetched {f.fetchedAt}</span>
                  <span className="mt-2 flex gap-2">
                    <button className={btnCls} onClick={() => { setEditingFact(f.id); setFactForm({ topic: f.topic, fact: f.fact, source: f.source, sourceUrl: f.sourceUrl }); }}>Edit</button>
                    <button className={btnCls} onClick={() => { if (window.confirm("Ye memory fact delete kar dein?")) persistMemory(memoryFacts.filter((x) => x.id !== f.id), "memory.fact_deleted", f.fact.slice(0, 80)); }}>Delete</button>
                  </span>
                </li>
              ))}</ul>
            </div>
          ) : null}

          {!["reports", "intelligence", "automation", "notifications", "search", "audit", "security", "settings", "knowledge"].includes(slug) ? (
            <div>
              <h3 className="font-extrabold">{nav} summary from entered records</h3>
              <p className="mt-2 text-sm font-semibold">{assistantLocalAnswer(slug, nav, all) ?? `No ${nav} records entered yet. Create records and this summary, KPIs, reports, notifications and assistant answers calculate from them immediately.`}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <button className={primaryCls} onClick={() => { setReportType(REPORT_TYPES[0]); setReportText(generateReport(`${nav} summary`, mine, new Date().toLocaleString())); }}>Generate {nav} report</button>
                {reportText ? <button className={btnCls} onClick={() => downloadFile(`${slug}-report.txt`, reportText, "text/plain")}>Download report</button> : null}
              </div>
              {reportText ? <pre className="surface mt-4 whitespace-pre-wrap rounded-xl p-4 text-sm">{reportText}</pre> : null}
            </div>
          ) : null}
        </div>
      ) : null}

      {tab === "api" ? (
        <div className="mt-5">
          <p className="muted text-sm">Live check of this module API endpoint. It returns source, freshness, last sync and missing sources.</p>
          <button onClick={checkApi} disabled={apiState === "loading"} className="mt-4 rounded-full bg-[#171a21] px-6 py-3 font-bold text-white disabled:opacity-60">
            {apiState === "loading" ? "Checking..." : "Check API status"}</button>
          {apiMessage ? <p className="mt-4 rounded-xl border border-dashed p-4 text-sm font-semibold" role="status">{apiMessage}</p> : null}
        </div>
      ) : null}
    </section>
  );
}
