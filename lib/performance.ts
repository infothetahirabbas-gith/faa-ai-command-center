// Employee Performance Intelligence. Pure logic over entered records only.
// No fake winners, scores or verification: missing evidence = Unverified.
export const PERF_VERSION = "1.1.0";
export const PERF_KEY = "faa-performance-v1";

export type VerifyStatus = "Verified Complete" | "Partially Verified" | "Pending Verification" | "Unverified" | "Rejected Claim" | "Requires Manager Review";
export interface Evidence { id: string; employee: string; module: string; title: string; status: string; date: string; }
export interface Claim { id: string; title: string; claimedCount: number; evidenceRefs: string[]; claimedAt: string; }
export interface Verification { claimId: string; claim: string; status: VerifyStatus; evidenceRefs: string[]; verifiedAt: string; confidence: number; reason: string; nextAction: string; flags: string[]; }
export interface ClosingReport {
  id: string; employee: string; employeeId: string; department: string; designation: string; manager: string;
  date: string; shift: string; assigned: number; completed: number; partial: number; notCompleted: number;
  leads: number; customersContacted: number; calls: number; whatsapp: number; emails: number; followups: number;
  bookings: number; revenue: number; complaintsResolved: number; meetings: number; achievements: string;
  pendingWhat: string; pendingWhy: string; pendingNext: string; pendingOwner: string; pendingDue: string;
  selfAchieved: string; selfWell: string; selfWrong: string; selfDifficulty: string; selfImprove: string; selfNeed: string; tomorrowPriority: string;
  claims: Claim[]; submittedAt: string; critical: boolean; managerFeedback?: string; managerDecision?: string;
}
export interface Appeal { id: string; employee: string; subject: string; originalDecision: string; appeal: string; evidence: string; status: "Open" | "Resolved"; resolution?: string; createdAt: string; }
export interface PerfState { reports: ClosingReport[]; appeals: Appeal[]; awardApprovals: Record<string, string>; notificationsRead: string[]; scheduleRuns: string[]; }
export const emptyPerf = (): PerfState => ({ reports: [], appeals: [], awardApprovals: {}, notificationsRead: [], scheduleRuns: [] });

export const DEPARTMENTS = ["Sales", "Marketing", "Operations", "Customer Support", "HR", "Finance", "Calling", "Visa Operations", "Umrah Operations", "Flight Ticketing", "Tours and Travel", "Management"];
export const DEPT_KPIS: Record<string, { kpi: string; weight: number }[]> = {
  Sales: [{ kpi: "Qualified leads handled", weight: 15 }, { kpi: "Customer response time", weight: 15 }, { kpi: "Follow-up completion", weight: 20 }, { kpi: "Conversion rate", weight: 20 }, { kpi: "Bookings", weight: 15 }, { kpi: "Revenue", weight: 10 }, { kpi: "Customer satisfaction", weight: 5 }],
  Marketing: [{ kpi: "Campaign execution", weight: 20 }, { kpi: "Lead quality", weight: 20 }, { kpi: "Campaign performance", weight: 20 }, { kpi: "Creative delivery", weight: 15 }, { kpi: "SEO progress", weight: 10 }, { kpi: "Reporting accuracy", weight: 15 }],
  Operations: [{ kpi: "Task completion", weight: 25 }, { kpi: "Process accuracy", weight: 25 }, { kpi: "Timely execution", weight: 20 }, { kpi: "Issue resolution", weight: 20 }, { kpi: "Handover quality", weight: 10 }],
  "Customer Support": [{ kpi: "Response time", weight: 30 }, { kpi: "Resolution rate", weight: 30 }, { kpi: "Customer satisfaction", weight: 25 }, { kpi: "Follow-up quality", weight: 15 }],
  HR: [{ kpi: "Recruitment progress", weight: 25 }, { kpi: "Hiring quality", weight: 25 }, { kpi: "Onboarding", weight: 20 }, { kpi: "Attendance administration", weight: 15 }, { kpi: "HR task completion", weight: 15 }],
  Finance: [{ kpi: "Reporting accuracy", weight: 30 }, { kpi: "Reconciliation", weight: 25 }, { kpi: "Payment processing", weight: 20 }, { kpi: "Documentation", weight: 15 }, { kpi: "Deadline compliance", weight: 10 }],
};
export const kpisFor = (dept: string) => DEPT_KPIS[dept] ?? DEPT_KPIS.Operations;

const doneStatuses = ["completed", "complete", "done", "won", "confirmed", "resolved", "booked", "paid", "closed"];
export function verifyClaim(claim: Claim, employee: string, evidence: Evidence[], priorClaims: Claim[] = [], now = new Date().toISOString()): Verification {
  const flags: string[] = [];
  const refs = claim.evidenceRefs.filter(Boolean);
  const matched = evidence.filter((e) => refs.includes(e.id));
  const own = matched.filter((e) => e.employee.toLowerCase() === employee.toLowerCase());
  const completed = own.filter((e) => doneStatuses.includes(e.status.toLowerCase()));
  if (priorClaims.some((p) => p.id !== claim.id && p.title.toLowerCase() === claim.title.toLowerCase() && p.evidenceRefs.some((r) => refs.includes(r)))) flags.push("Duplicate claim: same work or evidence submitted before");
  if (claim.claimedCount > Math.max(completed.length, 0) && refs.length) flags.push("Claimed count is higher than completed evidence records");
  if (matched.some((e) => e.date > claim.claimedAt.slice(0, 10))) flags.push("Evidence dated after claimed completion");
  let status: VerifyStatus, confidence: number, reason: string, nextAction: string;
  if (!refs.length) { status = "Unverified"; confidence = 0; reason = "Koi evidence reference nahi diya gaya, is liye verify nahi ho sakta. Evidence invent nahi ki gayi."; nextAction = "Employee task, CRM, call, WhatsApp ya booking record ka reference de."; }
  else if (!matched.length) { status = "Unverified"; confidence = 10; reason = "Diye gaye references entered records mein nahi mile. External system connected nahi, is liye unverified."; nextAction = "Sahi record ID dein ya manager review kare."; }
  else if (!own.length) { status = "Requires Manager Review"; confidence = 30; reason = "Evidence kisi aur employee ke naam par hai."; nextAction = "Manager ownership confirm kare."; flags.push("Evidence belongs to another employee"); }
  else if (flags.length && completed.length === 0) { status = "Requires Manager Review"; confidence = 35; reason = flags.join("; "); nextAction = "Manager evidence check karke approve ya challenge kare."; }
  else if (completed.length >= claim.claimedCount && claim.claimedCount > 0) { status = "Verified Complete"; confidence = 95; reason = `${completed.length} completed evidence record(s) claim se match karte hain.`; nextAction = "Koi action nahi, verified achievement count hogi."; }
  else if (completed.length > 0) { status = "Partially Verified"; confidence = 65; reason = `Claim ${claim.claimedCount}, completed evidence ${completed.length}.`; nextAction = "Baqi kaam ka evidence dein ya claim correct karein."; }
  else { status = "Pending Verification"; confidence = 40; reason = "Evidence mila lekin status completed nahi hai."; nextAction = "Kaam complete karke record update karein."; }
  if (status === "Verified Complete" && flags.some((f) => f.startsWith("Duplicate"))) { status = "Requires Manager Review"; confidence = 45; reason += " Duplicate flag ki wajah se manager review zaroori hai."; }
  return { claimId: claim.id, claim: claim.title, status, evidenceRefs: refs, verifiedAt: now, confidence, reason, nextAction, flags };
}
export const verifyReport = (r: ClosingReport, evidence: Evidence[], all: ClosingReport[] = []) =>
  r.claims.map((c) => verifyClaim(c, r.employee, evidence, all.filter((x) => x.id !== r.id && x.employee === r.employee).flatMap((x) => x.claims)));

export interface ScoreBreakdown { total: number; completion: number; verification: number; quality: number; timeliness: number; target: number; consistency: number; explanation: string[]; }
export function scoreReports(reports: ClosingReport[], evidence: Evidence[], opts: { approvedLeaveDays?: number; workloadFactor?: number } = {}): ScoreBreakdown {
  if (!reports.length) return { total: 0, completion: 0, verification: 0, quality: 0, timeliness: 0, target: 0, consistency: 0, explanation: ["Koi closing report nahi, score 0 hai, invent nahi kiya gaya."] };
  const assigned = reports.reduce((s, r) => s + r.assigned, 0), completed = reports.reduce((s, r) => s + r.completed, 0);
  const partial = reports.reduce((s, r) => s + r.partial, 0), notDone = reports.reduce((s, r) => s + r.notCompleted, 0);
  const completion = assigned ? Math.min(100, ((completed + partial * 0.5) / assigned) * 100) : 0;
  const vers = reports.flatMap((r) => verifyReport(r, evidence, reports));
  const verification = vers.length ? (vers.filter((v) => v.status === "Verified Complete").length / vers.length) * 100 : 0;
  const quality = Math.max(0, 100 - (assigned ? (notDone / assigned) * 100 : 0) - vers.filter((v) => v.flags.length).length * 10);
  const timeliness = reports.length ? (reports.filter((r) => r.submittedAt.slice(0, 10) === r.date).length / reports.length) * 100 : 0;
  const activity = reports.reduce((s, r) => s + r.followups + r.bookings * 3 + r.complaintsResolved * 2, 0);
  const target = Math.min(100, (activity / Math.max(1, reports.length * 5)) * 100);
  const days = new Set(reports.map((r) => r.date)).size;
  const consistency = Math.min(100, (days / Math.max(1, reports.length)) * 100);
  const workload = Math.min(1.15, Math.max(0.85, opts.workloadFactor ?? 1));
  const leaveAdj = (opts.approvedLeaveDays ?? 0) > 0 ? 2 : 0;
  const raw = completion * 0.25 + verification * 0.25 + quality * 0.15 + timeliness * 0.1 + target * 0.15 + consistency * 0.1;
  const total = Math.round(Math.min(100, raw * workload + leaveAdj) * 10) / 10;
  return { total, completion: r1(completion), verification: r1(verification), quality: r1(quality), timeliness: r1(timeliness), target: r1(target), consistency: r1(consistency),
    explanation: [`Completion ${r1(completion)}% (${completed} completed, ${partial} partial, ${assigned} assigned)`, `Verified ${r1(verification)}% claims, unverified achievement count nahi hoti`, `Quality ${r1(quality)}, timeliness ${r1(timeliness)}, target activity ${r1(target)}, consistency ${r1(consistency)}`, `Workload factor ${workload}, approved leave adjustment ${leaveAdj}, duplicate work reward nahi milta`] };
}
const r1 = (n: number) => Math.round(n * 10) / 10;

export function strengthsWeaknesses(reports: ClosingReport[], evidence: Evidence[]) {
  const s = scoreReports(reports, evidence); const strengths: string[] = [], weaknesses: string[] = [];
  if (!reports.length) return { strengths: ["Data nahi hai, strength invent nahi ki gayi."], weaknesses: ["Pehli daily closing report submit karein taake analysis ho sake."] };
  if (s.completion >= 80) strengths.push(`Task completion mazboot hai: ${s.completion}%.`);
  if (s.verification >= 80) strengths.push(`Verified work mazboot hai: ${s.verification}% claims evidence se verified.`);
  if (reports.reduce((a, r) => a + r.followups, 0) >= reports.length * 3) strengths.push("Customer follow-ups mein consistent performance hai.");
  if (s.timeliness >= 90) strengths.push("Reports waqt par submit hoti hain.");
  if (s.completion < 60) weaknesses.push(`Completion kam hai: ${s.completion}%. Overdue tasks pehle complete karein.`);
  if (s.verification < 60) weaknesses.push(`Verified work kam hai: ${s.verification}%. Har claim ke sath record reference dein.`);
  if (reports.some((r) => r.notCompleted > 0)) weaknesses.push("Pending kaam repeat ho raha hai, next action aur due date clear rakhein.");
  if (!strengths.length) strengths.push("Abhi koi mazboot area data se sabit nahi, mazeed verified kaam se analysis behtar hoga.");
  if (!weaknesses.length) weaknesses.push("Koi bari kamzori data mein nazar nahi aayi, consistency barqarar rakhein.");
  return { strengths, weaknesses };
}
export function improvementPlan(reports: ClosingReport[], evidence: Evidence[]) {
  const s = scoreReports(reports, evidence);
  return [
    { priority: 1, action: "Overdue aur pending tasks pehle complete karein", reason: `Completion ${s.completion}% hai`, success: "Agli report mein completion 80% ya zyada" },
    { priority: 2, action: "Har completed claim ke sath evidence reference dein", reason: `Verification ${s.verification}% hai`, success: "Verified claims 80% ya zyada" },
    { priority: 3, action: "Follow-ups rozana closing se pehle clear karein", reason: "Follow-up consistency customer impact barhati hai", success: "Overdue follow-ups 0" },
    { priority: 4, action: "Documentation quality behtar karein", reason: `Quality score ${s.quality} hai`, success: "Manager challenge 0" },
    { priority: 5, action: "Haftay ke akhir par progress review karein", reason: "Consistency awards ke liye zaroori hai", success: "Weekly score pichle haftay se behtar" },
  ];
}
export function coachAnswer(q: string, reports: ClosingReport[], evidence: Evidence[]): string {
  const s = scoreReports(reports, evidence); const sw = strengthsWeaknesses(reports, evidence); const lower = q.toLowerCase();
  if (!reports.length) return "Abhi aap ki koi closing report nahi hai, is liye performance invent nahi kar sakta. Pehle End My Workday se report submit karein.";
  if (lower.includes("weak") || lower.includes("kamzor")) return `Aap ki kamzoriyan data se: ${sw.weaknesses.join(" ")} Score ${s.total}/100.`;
  if (lower.includes("improve") || lower.includes("behtar") || lower.includes("best")) return `Improvement plan: ${improvementPlan(reports, evidence).map((p) => `${p.priority}. ${p.action} (${p.success})`).join(" ")}`;
  if (lower.includes("score") && (lower.includes("decrease") || lower.includes("kam") || lower.includes("why") || lower.includes("kyun"))) return `Score ${s.total}/100 hai. Wajah: ${s.explanation.join("; ")}.`;
  if (lower.includes("tomorrow") || lower.includes("kal")) return `Kal ki priority: ${reports[reports.length - 1].tomorrowPriority || "overdue tasks aur follow-ups clear karein"}.`;
  return `Aaj ki performance score ${s.total}/100. Strengths: ${sw.strengths.join(" ")} Weaknesses: ${sw.weaknesses.join(" ")} Source: ${reports.length} closing report(s), verified claims ${s.verification}%.`;
}

export type AwardPeriod = "month" | "3months" | "6months" | "year";
export function periodRange(period: AwardPeriod, anchor = new Date()): { start: string; end: string; label: string } {
  const y = anchor.getFullYear(), m = anchor.getMonth();
  const iso = (d: Date) => d.toISOString().slice(0, 10);
  if (period === "month") return { start: iso(new Date(Date.UTC(y, m, 1))), end: iso(new Date(Date.UTC(y, m + 1, 0))), label: anchor.toLocaleString("en", { month: "long", year: "numeric", timeZone: "UTC" }) };
  if (period === "3months") { const q = Math.floor(m / 3) * 3; return { start: iso(new Date(Date.UTC(y, q, 1))), end: iso(new Date(Date.UTC(y, q + 3, 0))), label: `Three Months ${y} Q${q / 3 + 1}` }; }
  if (period === "6months") { const h = m < 6 ? 0 : 6; return { start: iso(new Date(Date.UTC(y, h, 1))), end: iso(new Date(Date.UTC(y, h + 6, 0))), label: `Six Months ${y} ${h === 0 ? "Jan-Jun" : "Jul-Dec"}` }; }
  return { start: `${y}-01-01`, end: `${y}-12-31`, label: `Employee of the Year ${y}` };
}
export interface Ranking { employee: string; department: string; designation: string; score: number; reports: number; verifiedPct: number; completed: number; explanation: string; }
export function rankings(reports: ClosingReport[], evidence: Evidence[], period: AwardPeriod, anchor = new Date(), department = ""): Ranking[] {
  const { start, end } = periodRange(period, anchor);
  const inPeriod = reports.filter((r) => r.date >= start && r.date <= end && (!department || r.department === department));
  const byEmp = new Map<string, ClosingReport[]>();
  inPeriod.forEach((r) => byEmp.set(r.employee, [...(byEmp.get(r.employee) ?? []), r]));
  return [...byEmp.entries()].map(([employee, rs]) => {
    const s = scoreReports(rs, evidence);
    const months = new Set(rs.map((r) => r.date.slice(0, 7))).size;
    const consistencyBonus = period === "month" ? 0 : Math.min(5, months);
    return { employee, department: rs[0].department, designation: rs[0].designation, score: r1(Math.min(100, s.total * 0.95 + consistencyBonus)), reports: rs.length, verifiedPct: s.verification, completed: rs.reduce((a, r) => a + r.completed, 0),
      explanation: `${rs.length} report(s), ${months} month(s) consistency, verified ${s.verification}%, completed ${rs.reduce((a, r) => a + r.completed, 0)}. Sirf activity count par selection nahi.` };
  }).sort((a, b) => b.score - a.score);
}
export const departmentWinners = (reports: ClosingReport[], evidence: Evidence[], period: AwardPeriod, anchor = new Date()) =>
  DEPARTMENTS.map((d) => ({ department: d, winner: rankings(reports, evidence, period, anchor, d)[0] ?? null })).filter((x) => x.winner);

export function filterReports(reports: ClosingReport[], evidence: Evidence[], f: { employee?: string; department?: string; date?: string; manager?: string; status?: string; minScore?: number; criticalOnly?: boolean }) {
  return reports.filter((r) =>
    (!f.employee || r.employee.toLowerCase().includes(f.employee.toLowerCase())) &&
    (!f.department || r.department === f.department) && (!f.date || r.date === f.date) &&
    (!f.manager || r.manager.toLowerCase().includes(f.manager.toLowerCase())) &&
    (!f.criticalOnly || r.critical) &&
    (!f.status || verifyReport(r, evidence, reports).some((v) => v.status === f.status)) &&
    (f.minScore === undefined || scoreReports([r], evidence).total >= f.minScore));
}
export function assistantPerformanceAnswer(q: string, reports: ClosingReport[], evidence: Evidence[], employees: string[] = [], today = new Date().toISOString().slice(0, 10)): string {
  const lower = q.toLowerCase(); const todays = reports.filter((r) => r.date === today);
  if (lower.includes("not submitted") || lower.includes("nahi bheji") || lower.includes("missing")) {
    const submitted = new Set(todays.map((r) => r.employee)); const missing = employees.filter((e) => !submitted.has(e));
    return employees.length ? `Aaj ${todays.length} report(s) submit hui. Not submitted: ${missing.length ? missing.join(", ") : "koi nahi"}. Source: entered closing reports, date ${today}.` : `Aaj ${todays.length} report(s) submit hui. Employee list entered nahi, is liye missing naam invent nahi kar sakta.`;
  }
  if (lower.includes("without evidence") || lower.includes("unverified") || lower.includes("evidence nahi")) {
    const bad = reports.flatMap((r) => verifyReport(r, evidence, reports).filter((v) => v.status === "Unverified").map((v) => `${r.employee}: ${v.claim}`));
    return bad.length ? `Evidence ke baghair claims: ${bad.join("; ")}. Ye verified achievement count nahi hoti.` : "Koi unverified claim entered reports mein nahi mila.";
  }
  if (lower.includes("best employee") || lower.includes("employee of")) {
    const top = rankings(reports, evidence, "month")[0];
    return top ? `Is month provisional leader ${top.employee} (${top.department}) score ${top.score}. ${top.explanation} Final award manager approval ke baad hoga.` : "Is month koi closing report nahi, winner invent nahi kar sakta.";
  }
  if (lower.includes("department") && (lower.includes("pending") || lower.includes("best") || lower.includes("perform"))) {
    const byDept = DEPARTMENTS.map((d) => ({ d, pending: reports.filter((r) => r.department === d).reduce((s, r) => s + r.notCompleted, 0), n: reports.filter((r) => r.department === d).length })).filter((x) => x.n);
    if (!byDept.length) return "Department data ke liye closing reports nahi hain.";
    const worst = [...byDept].sort((a, b) => b.pending - a.pending)[0];
    return `Sab se zyada pending work ${worst.d} mein hai: ${worst.pending} task(s), ${worst.n} report(s) se. Source: entered closing reports.`;
  }
  if (lower.includes("closing") || lower.includes("today") || lower.includes("aaj") || lower.includes("performance") || lower.includes("summary")) {
    if (!todays.length) return `Aaj (${today}) koi closing report submit nahi hui. Data missing hai, summary invent nahi kar sakta.`;
    return `Aaj ki summary: ${todays.length} report(s), completed ${todays.reduce((s, r) => s + r.completed, 0)}, pending ${todays.reduce((s, r) => s + r.notCompleted, 0)}, unverified claims ${todays.flatMap((r) => verifyReport(r, evidence, reports)).filter((v) => v.status === "Unverified").length}. Employees: ${todays.map((r) => r.employee).join(", ")}.`;
  }
  return "Performance sawal samajh nahi aaya. Poochein: aaj ki closing reports, kis ne report nahi bheji, unverified work, best employee, department pending.";
}
export const canViewPerformance = (viewer: { role: string; employee?: string; department?: string }, target: { employee: string; department: string }) =>
  ["CEO", "Super Admin", "GM (General Manager)", "Admin"].includes(viewer.role) ||
  (["Department Head", "Manager", "Team Lead"].includes(viewer.role) && viewer.department === target.department) ||
  viewer.employee === target.employee;
export const scheduleKey = (kind: string, date: string) => `${kind}:${date}`;
export function runSchedule(state: PerfState, kind: string, date: string): { state: PerfState; ran: boolean } {
  const key = scheduleKey(kind, date);
  if (state.scheduleRuns.includes(key)) return { state, ran: false };
  return { state: { ...state, scheduleRuns: [...state.scheduleRuns, key] }, ran: true };
}
export const PERF_AGENTS = [
  ["Chief Operations Agent", "Company performance aur operational intelligence"], ["HR Intelligence Agent", "Performance, attendance, awards"],
  ["Employee Verification Agent", "Daily work evidence se verify karta hai"], ["Performance Coach Agent", "Personal improvement guidance"],
  ["Department Intelligence Agent", "Department performance"], ["CEO Reporting Agent", "Daily weekly monthly executive reports"],
  ["Awards Intelligence Agent", "Award winners recommend karta hai, final approval manager ka"], ["Anomaly Detection Agent", "Suspicious claims flag, auto punish kabhi nahi"],
  ["Communication Agent", "Notifications aur reports"], ["Data Intelligence Agent", "Historical trends aur forecast"],
] as const;
export function perfNotifications(reports: ClosingReport[], evidence: Evidence[], employees: string[], today: string) {
  const notes: { id: string; audience: string; text: string }[] = [];
  const submitted = new Set(reports.filter((r) => r.date === today).map((r) => r.employee));
  employees.filter((e) => !submitted.has(e)).forEach((e) => notes.push({ id: `missing-${e}-${today}`, audience: "Manager + CEO", text: `${e} ne aaj closing report submit nahi ki.` }));
  reports.flatMap((r) => verifyReport(r, evidence, reports).filter((v) => v.status === "Unverified").map((v) => ({ id: `unv-${v.claimId}`, audience: "Manager", text: `${r.employee} ka claim unverified hai: ${v.claim}` }))).forEach((n) => notes.push(n));
  reports.filter((r) => r.date === today).forEach((r) => notes.push({ id: `ceo-${r.id}`, audience: "CEO", text: `${r.employee} (${r.department}) closing report submit ho gayi, score ${scoreReports([r], evidence).total}.` }));
  return notes;
}
