"use client";
import { useEffect, useMemo, useState } from "react";
import { RECORDS_KEY, loadJson, saveJson, type LocalRecord } from "@/lib/local";
import * as P from "@/lib/performance";

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return <section className="surface rounded-2xl p-5"><h2 className="text-xl font-extrabold">{title}</h2><div className="mt-3 space-y-3 text-sm">{children}</div></section>;
}
const inp = "surface w-full rounded-xl px-3 py-2.5";
const btn = "rounded-full bg-[#981b2b] px-5 py-2.5 text-sm font-bold text-white";
const btn2 = "surface rounded-full px-5 py-2.5 text-sm font-bold";
const today = () => new Date().toISOString().slice(0, 10);

export default function PerformancePanel({ kind = "performance" }: { kind?: string }) {
  const [state, setState] = useState<P.PerfState>(P.emptyPerf());
  const [records, setRecords] = useState<LocalRecord[]>([]);
  const [msg, setMsg] = useState("");
  const [form, setForm] = useState<Record<string, string>>({ date: today(), department: "Sales", shift: "Day", assigned: "0", completed: "0", partial: "0", notCompleted: "0", leads: "0", customersContacted: "0", calls: "0", whatsapp: "0", emails: "0", followups: "0", bookings: "0", revenue: "0", complaintsResolved: "0", meetings: "0" });
  const [claimTitle, setClaimTitle] = useState(""); const [claimCount, setClaimCount] = useState("1"); const [claimRefs, setClaimRefs] = useState("");
  const [filter, setFilter] = useState({ employee: "", department: "", date: "", manager: "", status: "", criticalOnly: false });
  const [period, setPeriod] = useState<P.AwardPeriod>("month"); const [awardDept, setAwardDept] = useState("");
  const [question, setQuestion] = useState("Aaj ki closing reports dikhao"); const [answer, setAnswer] = useState("");
  const [coachQ, setCoachQ] = useState("How was my performance today?"); const [coachA, setCoachA] = useState("");
  const [appeal, setAppeal] = useState({ employee: "", subject: "", originalDecision: "", appeal: "", evidence: "" });
  const [drill, setDrill] = useState("");
  useEffect(() => { setState({ ...P.emptyPerf(), ...loadJson(P.PERF_KEY, P.emptyPerf()) }); setRecords(loadJson(RECORDS_KEY, [])); }, []);
  const persist = (next: P.PerfState) => { setState(next); saveJson(P.PERF_KEY, next); };
  const evidence: P.Evidence[] = useMemo(() => records.filter((r) => !r.deletedAt).map((r) => ({ id: r.id, employee: r.employee || r.owner || "", module: r.module, title: r.title, status: r.status, date: (r.updatedAt || r.createdAt || "").slice(0, 10) })), [records]);
  const employees = useMemo(() => [...new Set([...records.filter((r) => r.module === "employees").map((r) => r.title), ...state.reports.map((r) => r.employee)])].filter(Boolean), [records, state]);
  const reports = state.reports;
  const filtered = P.filterReports(reports, evidence, filter);
  const ranks = P.rankings(reports, evidence, period, new Date(), awardDept);
  const deptWinners = P.departmentWinners(reports, evidence, period);
  const notes = P.perfNotifications(reports, evidence, employees, today());
  const myName = form.employee || reports[reports.length - 1]?.employee || "";
  const myReports = reports.filter((r) => r.employee === myName);
  const myScore = P.scoreReports(myReports, evidence); const sw = P.strengthsWeaknesses(myReports, evidence);

  function submitReport() {
    if (!form.employee?.trim()) { setMsg("Employee name lazmi hai. Pehle Employees module mein employee add karein ya naam likhein."); return; }
    const n = (k: string) => Math.max(0, Number(form[k] || 0) || 0);
    const report: P.ClosingReport = {
      id: `cr-${Date.now()}`, employee: form.employee.trim(), employeeId: form.employeeId || "", department: form.department, designation: form.designation || "", manager: form.manager || "",
      date: form.date || today(), shift: form.shift || "Day", assigned: n("assigned"), completed: n("completed"), partial: n("partial"), notCompleted: n("notCompleted"),
      leads: n("leads"), customersContacted: n("customersContacted"), calls: n("calls"), whatsapp: n("whatsapp"), emails: n("emails"), followups: n("followups"),
      bookings: n("bookings"), revenue: n("revenue"), complaintsResolved: n("complaintsResolved"), meetings: n("meetings"), achievements: form.achievements || "",
      pendingWhat: form.pendingWhat || "", pendingWhy: form.pendingWhy || "", pendingNext: form.pendingNext || "", pendingOwner: form.pendingOwner || form.employee, pendingDue: form.pendingDue || "",
      selfAchieved: form.selfAchieved || "", selfWell: form.selfWell || "", selfWrong: form.selfWrong || "", selfDifficulty: form.selfDifficulty || "", selfImprove: form.selfImprove || "", selfNeed: form.selfNeed || "", tomorrowPriority: form.tomorrowPriority || "",
      claims: claimTitle.trim() ? [{ id: `cl-${Date.now()}`, title: claimTitle.trim(), claimedCount: Math.max(1, Number(claimCount) || 1), evidenceRefs: claimRefs.split(",").map((x) => x.trim()).filter(Boolean), claimedAt: new Date().toISOString() }] : [],
      submittedAt: new Date().toISOString(), critical: form.critical === "yes",
    };
    const vers = P.verifyReport(report, evidence, reports);
    persist({ ...state, reports: [...reports, report] });
    setMsg(`Daily closing report CEO dashboard par submit ho gayi. AI verification: ${vers.length ? vers.map((v) => `${v.claim} = ${v.status} (${v.reason})`).join("; ") : "koi claim nahi diya gaya"}. Score ${P.scoreReports([report], evidence).total}/100.`);
  }
  const F = (label: string, key: string, type = "text") => (
    <label className="text-sm font-semibold">{label}<input type={type} className={inp} value={form[key] ?? ""} onChange={(e) => setForm({ ...form, [key]: e.target.value })} /></label>
  );

  return (
    <div className="space-y-6">
      <section className="fade-up rounded-3xl border-2 border-[#981b2b] p-6">
        <span className="rounded-full bg-[#981b2b] px-4 py-1.5 text-sm font-extrabold text-white">NEW v1.1 Employee Performance Intelligence</span>
        <h1 className="mt-3 text-3xl font-extrabold">{kind === "awards" ? "Awards Center" : kind === "closing" ? "Daily Closing Reports, CEO Dashboard" : kind === "my" ? "My Performance Dashboard" : "CEO Master Performance Dashboard"}</h1>
        <p className="mt-2 font-bold">Daily sign-off, AI work verification evidence se, personal dashboard, department rankings, Employee of the Month / 3 Months / 6 Months / Year. Fake winner, fake score, fake verification kabhi nahi. Data entered records se hai, central database credentials ke baad company-wide hoga.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <a className={btn} href="/closing-reports/">End My Workday / Submit Daily Report</a>
          <a className={btn2} href="/my-performance/">My Performance</a><a className={btn2} href="/awards/">Awards Center</a><a className={btn2} href="/performance/">CEO Performance</a>
        </div>
        {msg ? <p className="mt-3 rounded-xl border border-dashed p-3 text-sm font-semibold" role="status">{msg}</p> : null}
      </section>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[["Total employees (entered)", employees.length], ["Closing reports", reports.length], ["Aaj submit", reports.filter((r) => r.date === today()).length],
          ["Pending work", reports.reduce((s, r) => s + r.notCompleted, 0)], ["Unverified claims", reports.flatMap((r) => P.verifyReport(r, evidence, reports)).filter((v) => v.status === "Unverified").length],
          ["Verified claims", reports.flatMap((r) => P.verifyReport(r, evidence, reports)).filter((v) => v.status === "Verified Complete").length],
          ["Average score", reports.length ? P.scoreReports(reports, evidence).total : 0], ["Notifications", notes.length]].map(([l, v]) => (
          <div key={String(l)} className="surface rounded-2xl p-4"><p className="muted text-xs font-bold uppercase">{l}</p><p className="mt-1 text-2xl font-extrabold">{v}</p></div>))}
      </div>

      {(kind === "closing" || kind === "performance") && (
        <Card title="End My Workday, daily closing report">
          <p className="muted">Shift khatam honay par reminder: incomplete tasks, pending assignments, overdue follow-ups aur handover pehle check karein. Evidence reference entered record ki ID hai, Employees, Leads, Calling, WhatsApp, Bookings modules se.</p>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {F("Employee name", "employee")}{F("Employee ID", "employeeId")}
            <label className="text-sm font-semibold">Department<select className={inp} value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })}>{P.DEPARTMENTS.map((d) => <option key={d}>{d}</option>)}</select></label>
            {F("Designation", "designation")}{F("Reporting manager", "manager")}{F("Working date", "date", "date")}{F("Shift", "shift")}
            {F("Tasks assigned", "assigned", "number")}{F("Tasks completed", "completed", "number")}{F("Partially completed", "partial", "number")}{F("Not completed", "notCompleted", "number")}
            {F("Leads handled", "leads", "number")}{F("Customers contacted", "customersContacted", "number")}{F("Calls made", "calls", "number")}{F("WhatsApp handled", "whatsapp", "number")}
            {F("Emails sent", "emails", "number")}{F("Follow-ups completed", "followups", "number")}{F("Bookings generated", "bookings", "number")}{F("Revenue PKR", "revenue", "number")}
            {F("Complaints resolved", "complaintsResolved", "number")}{F("Meetings attended", "meetings", "number")}{F("Important achievements", "achievements")}
            {F("Pending: kya incomplete hai", "pendingWhat")}{F("Pending: kyun", "pendingWhy")}{F("Pending: next action", "pendingNext")}{F("Pending: responsible", "pendingOwner")}{F("Pending: expected date", "pendingDue", "date")}
            {F("Self: aaj kya achieve kiya", "selfAchieved")}{F("Self: kya acha hua", "selfWell")}{F("Self: kya galat hua", "selfWrong")}{F("Self: difficulties", "selfDifficulty")}
            {F("Self: improve kya karna hai", "selfImprove")}{F("Self: management se kya chahiye", "selfNeed")}{F("Kal ki priority", "tomorrowPriority")}
            <label className="text-sm font-semibold">Critical issue?<select className={inp} value={form.critical ?? "no"} onChange={(e) => setForm({ ...form, critical: e.target.value })}><option value="no">No</option><option value="yes">Yes, CEO alert</option></select></label>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="text-sm font-semibold">Work claim title<input className={inp} value={claimTitle} onChange={(e) => setClaimTitle(e.target.value)} placeholder="Misal: 5 follow-ups complete" /></label>
            <label className="text-sm font-semibold">Claimed count<input type="number" className={inp} value={claimCount} onChange={(e) => setClaimCount(e.target.value)} /></label>
            <label className="text-sm font-semibold">Evidence record IDs (comma)<input className={inp} value={claimRefs} onChange={(e) => setClaimRefs(e.target.value)} placeholder="Record ID yahan, baghair evidence Unverified" /></label>
          </div>
          <button className={btn} onClick={submitReport}>Submit Daily Report to CEO</button>
          <p className="muted">Evidence IDs dekhne ke liye module records export karein ya record title se pehchanein. Baghair evidence claim Unverified rahega, AI evidence invent nahi karega.</p>
        </Card>
      )}

      {(kind === "closing" || kind === "performance") && (
        <Card title="CEO closing reports, filters aur AI verification">
          <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
            <input aria-label="Filter employee" className={inp} placeholder="Employee" value={filter.employee} onChange={(e) => setFilter({ ...filter, employee: e.target.value })} />
            <select aria-label="Filter department" className={inp} value={filter.department} onChange={(e) => setFilter({ ...filter, department: e.target.value })}><option value="">All departments</option>{P.DEPARTMENTS.map((d) => <option key={d}>{d}</option>)}</select>
            <input aria-label="Filter date" type="date" className={inp} value={filter.date} onChange={(e) => setFilter({ ...filter, date: e.target.value })} />
            <input aria-label="Filter manager" className={inp} placeholder="Manager" value={filter.manager} onChange={(e) => setFilter({ ...filter, manager: e.target.value })} />
            <select aria-label="Filter verification" className={inp} value={filter.status} onChange={(e) => setFilter({ ...filter, status: e.target.value })}><option value="">All verification</option>{["Verified Complete", "Partially Verified", "Pending Verification", "Unverified", "Rejected Claim", "Requires Manager Review"].map((s) => <option key={s}>{s}</option>)}</select>
            <label className="flex items-center gap-2 font-semibold"><input type="checkbox" checked={filter.criticalOnly} onChange={(e) => setFilter({ ...filter, criticalOnly: e.target.checked })} /> Critical only</label>
          </div>
          {filtered.length === 0 ? <p className="muted">Koi closing report nahi mili. Pehle End My Workday se report submit karein, fake report nahi dikhayi jayegi.</p> :
            filtered.map((r) => { const vers = P.verifyReport(r, evidence, reports); const sc = P.scoreReports([r], evidence); return (
              <div key={r.id} className="rounded-2xl border p-4">
                <button className="font-extrabold text-[#981b2b]" onClick={() => setDrill(drill === r.id ? "" : r.id)}>{r.employee} ({r.department}) {r.date}, score {sc.total}/100, completed {r.completed}/{r.assigned}, pending {r.notCompleted}{r.critical ? ", CRITICAL" : ""}</button>
                <p className="muted">Manager {r.manager || "not entered"}, designation {r.designation || "not entered"}, bookings {r.bookings}, revenue PKR {r.revenue}, follow-ups {r.followups}. Pending: {r.pendingWhat || "none entered"} Next: {r.pendingNext || "none entered"}</p>
                {vers.map((v) => <p key={v.claimId}><strong>{v.claim}: {v.status}</strong> confidence {v.confidence}%. {v.reason} Next: {v.nextAction}{v.flags.length ? ` Flags: ${v.flags.join("; ")}` : ""}</p>)}
                {drill === r.id && <div className="mt-2 rounded-xl border border-dashed p-3"><p><strong>Drill-down Company, Department, Employee, Task, Evidence:</strong> {r.department} / {r.employee} / claims {r.claims.length}</p>
                  <p>Self assessment: {r.selfAchieved || "not entered"}. Difficulty: {r.selfDifficulty || "not entered"}. Kal priority: {r.tomorrowPriority || "not entered"}.</p>
                  <p>Score explanation: {sc.explanation.join("; ")}</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <button className={btn2} onClick={() => { persist({ ...state, reports: reports.map((x) => x.id === r.id ? { ...x, managerDecision: "Approved by manager" } : x) }); setMsg(`${r.employee} report manager approved, audit note save ho gaya.`); }}>Manager Approve</button>
                    <button className={btn2} onClick={() => { persist({ ...state, reports: reports.map((x) => x.id === r.id ? { ...x, managerDecision: "Challenged by manager, evidence review required" } : x) }); setMsg(`${r.employee} verification challenged, employee appeal kar sakta hai. Auto punish nahi hua.`); }}>Challenge Verification</button>
                    <button className={btn2} onClick={() => setMsg(`Improvement plan ${r.employee}: ${P.improvementPlan([r], evidence).map((p) => p.action).join("; ")}`)}>Assign Improvement Plan</button>
                  </div>{r.managerDecision ? <p className="mt-2 font-bold">{r.managerDecision}</p> : null}</div>}
              </div>); })}
        </Card>
      )}

      {kind === "my" && (
        <Card title="My performance, strengths, weaknesses, AI coach">
          <label className="text-sm font-semibold">Apna naam select / likhein (sirf apna dashboard)
            <input className={inp} value={form.employee ?? ""} onChange={(e) => setForm({ ...form, employee: e.target.value })} placeholder="Employee name" list="perf-employees" /></label>
          <datalist id="perf-employees">{employees.map((e) => <option key={e} value={e} />)}</datalist>
          {myReports.length === 0 ? <p className="muted">Is naam ki koi closing report nahi. Pehle daily report submit karein, score invent nahi hoga.</p> : <>
            <p className="text-2xl font-extrabold">Score {myScore.total}/100, completion {myScore.completion}%, verified {myScore.verification}%, quality {myScore.quality}</p>
            <p><strong>Strengths:</strong> {sw.strengths.join(" ")}</p><p><strong>Weaknesses:</strong> {sw.weaknesses.join(" ")}</p>
            <p><strong>Improvement plan:</strong></p><ol className="list-decimal pl-5">{P.improvementPlan(myReports, evidence).map((p) => <li key={p.priority}>{p.action}. Reason: {p.reason}. Success: {p.success}.</li>)}</ol>
            <p className="muted">Weekly/monthly history: {myReports.length} report(s), dates {myReports.map((r) => r.date).join(", ")}. Department KPIs: {P.kpisFor(myReports[0].department).map((k) => `${k.kpi} ${k.weight}%`).join(", ")}.</p>
          </>}
          <div className="flex flex-wrap gap-2"><input aria-label="Coach question" className={`${inp} max-w-xl`} value={coachQ} onChange={(e) => setCoachQ(e.target.value)} />
            <button className={btn} onClick={() => setCoachA(P.coachAnswer(coachQ, myReports, evidence))}>Ask AI Coach</button></div>
          {coachA ? <p className="rounded-xl border border-dashed p-3 font-semibold" role="status">{coachA}</p> : null}
        </Card>
      )}

      {(kind === "awards" || kind === "performance") && (
        <Card title="Awards Center, podium aur department winners (provisional, manager approval lazmi)">
          <div className="flex flex-wrap gap-2">
            {(["month", "3months", "6months", "year"] as P.AwardPeriod[]).map((p) => <button key={p} className={period === p ? btn : btn2} onClick={() => setPeriod(p)}>{p === "month" ? "Employee of the Month" : p === "3months" ? "Three Months" : p === "6months" ? "Six Months" : "Employee of the Year"}</button>)}
            <select aria-label="Award department" className={`${inp} max-w-xs`} value={awardDept} onChange={(e) => setAwardDept(e.target.value)}><option value="">Company-wide</option>{P.DEPARTMENTS.map((d) => <option key={d}>{d}</option>)}</select>
          </div>
          <p className="muted">Period: {P.periodRange(period).label} ({P.periodRange(period).start} to {P.periodRange(period).end}). Provisional ranking hai, final award manager approval ke baad. Winner invent nahi hota.</p>
          {ranks.length === 0 ? <p className="muted">Is period mein koi closing report nahi, is liye koi winner nahi dikhaya gaya.</p> : <>
            <div className="grid gap-3 sm:grid-cols-3">{ranks.slice(0, 3).map((r, i) => (
              <div key={r.employee} className="rounded-2xl border-2 border-[#981b2b] p-4 text-center">
                <p className="text-3xl font-extrabold">{i + 1}</p><p className="font-extrabold">{r.employee}</p>
                <p className="muted">{r.designation || "Designation not entered"}, {r.department}</p>
                <p className="text-xl font-extrabold">{r.score}/100</p><p className="muted">{r.explanation}</p>
                <p className="font-bold">{state.awardApprovals[`${period}-${r.employee}`] ?? "Manager approval pending"}</p>
                <button className={btn2} onClick={() => { persist({ ...state, awardApprovals: { ...state.awardApprovals, [`${period}-${r.employee}`]: "Approved by manager" } }); setMsg(`${r.employee} award manager approved aur history mein save ho gaya.`); }}>Approve Award</button>
              </div>))}</div>
            <ol className="list-decimal pl-5">{ranks.map((r) => <li key={r.employee}><strong>{r.employee}</strong> ({r.department}) {r.score}/100, reports {r.reports}, verified {r.verifiedPct}%, completed {r.completed}</li>)}</ol>
          </>}
          <p><strong>Department winners:</strong> {deptWinners.length ? deptWinners.map((x) => `${x.department}: ${x.winner!.employee} ${x.winner!.score}`).join("; ") : "koi department data nahi"}</p>
        </Card>
      )}

      <Card title="CEO AI assistant, performance sawal Roman Urdu / English">
        <div className="flex flex-wrap gap-2"><input aria-label="Performance question" className={`${inp} max-w-xl`} value={question} onChange={(e) => setQuestion(e.target.value)} />
          <button className={btn} onClick={() => setAnswer(P.assistantPerformanceAnswer(question, reports, evidence, employees, today()))}>Poochein</button>
          {["Aaj ki closing reports dikhao", "Who has not submitted today's report?", "Show me employees who claimed work without evidence", "Who is the best employee this month?"].map((q) => <button key={q} className={btn2} onClick={() => { setQuestion(q); setAnswer(P.assistantPerformanceAnswer(q, reports, evidence, employees, today())); }}>{q}</button>)}
        </div>
        {answer ? <p className="rounded-xl border border-dashed p-3 font-semibold" role="status">{answer}</p> : null}
      </Card>

      <Card title="Fairness, appeals, notifications, agents, scheduling">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {(Object.keys(appeal) as (keyof typeof appeal)[]).map((k) => <label key={k} className="text-sm font-semibold">{k}<input className={inp} value={appeal[k]} onChange={(e) => setAppeal({ ...appeal, [k]: e.target.value })} /></label>)}
        </div>
        <button className={btn2} onClick={() => { if (!appeal.employee || !appeal.appeal) { setMsg("Appeal ke liye employee aur appeal lazmi hai."); return; } persist({ ...state, appeals: [...state.appeals, { id: `ap-${Date.now()}`, ...appeal, status: "Open", createdAt: new Date().toISOString() }] }); setMsg("Appeal save ho gayi. Original decision, evidence aur resolution history mein rahenge."); }}>Submit Appeal</button>
        {state.appeals.map((a) => <p key={a.id}><strong>{a.employee}</strong> {a.subject}: {a.status}. Appeal: {a.appeal} <button className={btn2} onClick={() => persist({ ...state, appeals: state.appeals.map((x) => x.id === a.id ? { ...x, status: "Resolved", resolution: "Manager reviewed evidence and resolved" } : x) })}>Resolve</button></p>)}
        <p><strong>Notifications:</strong> {notes.length ? notes.map((n) => `[${n.audience}] ${n.text}`).join(" ") : "koi notification nahi"}</p>
        <p><strong>Performance agents:</strong> {P.PERF_AGENTS.map(([n, d]) => `${n}: ${d}`).join("; ")}</p>
        <div className="flex flex-wrap gap-2">{["daily", "weekly", "monthly", "quarterly", "six-month", "annual"].map((k) => <button key={k} className={btn2} onClick={() => { const out = P.runSchedule(state, k, today()); persist(out.state); setMsg(out.ran ? `${k} schedule run record ho gaya, duplicate report nahi banega.` : `${k} schedule aaj pehle hi run ho chuka hai, duplicate roka gaya.`); }}>Run {k} schedule</button>)}</div>
        <p className="muted">Privacy: employee sirf apna dashboard, manager sirf apna department, CEO company-wide. Server enforcement database/auth credentials ke baad, abhi local workspace rules labelled hain.</p>
      </Card>
    </div>
  );
}
