"use client";
import { useEffect, useState } from "react";
import { ROLE_PERMISSIONS } from "@/lib/auth";

type Draft = { id: string; title: string; detail: string; createdAt: string };
type Props = { slug: string; nav: string; columns: string[]; integrations: string[] };

// Working workspace for every module: search, tabs, validated local drafts.
// Drafts live in this browser only and are labelled local workspace data,
// never company data. Persistence activates with the database connection.
export default function ModuleWorkspace({ slug, nav, columns, integrations }: Props) {
  const [tab, setTab] = useState<"records" | "create" | "api">("records");
  const [query, setQuery] = useState("");
  const [title, setTitle] = useState("");
  const [detail, setDetail] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState("");
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [role, setRole] = useState("ceo");
  const [apiState, setApiState] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [apiMessage, setApiMessage] = useState("");
  const storageKey = `faa-drafts-${slug}`;

  useEffect(() => {
    try { setDrafts(JSON.parse(localStorage.getItem(storageKey) ?? "[]")); } catch { setDrafts([]); }
  }, [storageKey]);
  const persist = (next: Draft[]) => { setDrafts(next); localStorage.setItem(storageKey, JSON.stringify(next)); };

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (title.trim().length < 3) next.title = "Title needs at least 3 characters.";
    if (detail.trim().length < 5) next.detail = "Detail needs at least 5 characters.";
    if (/password|secret|token|api key/i.test(title + detail)) next.detail = "Never enter secrets here. Use environment variables.";
    setErrors(next);
    if (Object.keys(next).length) { setNotice(""); return; }
    persist([{ id: String(Date.now()), title: title.trim(), detail: detail.trim(), createdAt: new Date().toLocaleString() }, ...drafts]);
    setTitle(""); setDetail("");
    setNotice("Saved as a local workspace draft in this browser only. It is not company data and was not sent anywhere. Database persistence activates after connection.");
    setTab("records");
  }
  function remove(id: string) {
    if (!window.confirm("Delete this local draft?")) return;
    persist(drafts.filter((d) => d.id !== id));
    setNotice("Local draft deleted.");
  }
  async function checkApi() {
    setApiState("loading"); setApiMessage("");
    const resource = slug === "intelligence" ? "intelligence" : slug === "security" ? "security" : slug;
    try {
      const res = await fetch(`/api/${resource}/`, { headers: { accept: "application/json" } });
      const body = await res.json();
      setApiState("done");
      setApiMessage(`${body.status}: ${body.message} Source: ${body.source}. Last sync: ${body.lastSync}.`);
    } catch {
      setApiState("error");
      setApiMessage("API check failed in this browser. The module page itself is working; try again.");
    }
  }
  const visibleDrafts = drafts.filter((d) => (d.title + d.detail).toLowerCase().includes(query.toLowerCase()));

  return (
    <section className="surface rounded-2xl p-6" aria-label={`${nav} workspace`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-extrabold">Workspace</h2>
        <div className="flex gap-2" role="tablist" aria-label="Workspace tabs">
          {(["records", "create", "api"] as const).map((t) => (
            <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)}
              className={`rounded-full px-4 py-2 text-sm font-bold capitalize ${tab === t ? "bg-[#981b2b] text-white" : "surface"}`}>
              {t === "api" ? "API status" : t}
            </button>
          ))}
        </div>
      </div>
      {notice ? <p className="mt-4 rounded-xl border border-dashed p-4 text-sm font-semibold" role="status">{notice}</p> : null}

      {tab === "records" ? (
        <div className="mt-5">
          <label className="text-sm font-semibold">Search local drafts and record columns
            <input value={query} onChange={(e) => setQuery(e.target.value)}
              placeholder={`Search ${nav}...`} className="surface mt-1 w-full rounded-xl px-4 py-3" />
          </label>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead><tr>{columns.map((c) => <th key={c} className="border-b px-3 py-2 font-extrabold">{c}</th>)}</tr></thead>
              <tbody>
                <tr><td colSpan={columns.length} className="muted px-3 py-6 text-center">
                  Not connected. Data unavailable from the connected source. Company records appear after {integrations.join(", ")} connect and sync.
                </td></tr>
              </tbody>
            </table>
          </div>
          <h3 className="mt-6 font-extrabold">Local workspace drafts ({visibleDrafts.length})</h3>
          <p className="muted text-xs">Browser only, labelled local data, never company performance.</p>
          {visibleDrafts.length === 0 ? (
            <p className="muted mt-3 text-sm">No local drafts{query ? " match your search" : ""}. Use the Create tab to add one.</p>
          ) : (
            <ul className="mt-3 space-y-2">
              {visibleDrafts.map((d) => (
                <li key={d.id} className="surface flex flex-wrap items-start justify-between gap-3 rounded-xl px-4 py-3">
                  <span><strong>{d.title}</strong><br /><span className="muted text-sm">{d.detail}</span><br />
                  <span className="muted text-xs">Local draft, {d.createdAt}</span></span>
                  <button onClick={() => remove(d.id)} className="surface rounded-full px-4 py-2 text-sm font-bold">Delete</button>
                </li>
              ))}
            </ul>
          )}
          {slug === "security" ? (
            <div className="mt-6">
              <label className="text-sm font-semibold">Role explorer
                <select value={role} onChange={(e) => setRole(e.target.value)} className="surface mt-1 w-full rounded-xl px-3 py-3">
                  {Object.keys(ROLE_PERMISSIONS).map((r) => <option key={r} value={r}>{r.replace("_", " ")}</option>)}
                </select>
              </label>
              <p className="muted mt-3 text-sm">Permissions for {role.replace("_", " ")}: {ROLE_PERMISSIONS[role as keyof typeof ROLE_PERMISSIONS].join(", ")}.</p>
              <p className="muted mt-1 text-sm">Enforcement activates server side with auth and database credentials. This explorer changes nothing.</p>
            </div>
          ) : null}
          {slug === "knowledge" ? (
            <div className="mt-6">
              <label className="text-sm font-semibold">Validate a knowledge document locally
                <input type="file" className="surface mt-1 w-full rounded-xl px-3 py-3"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    setNotice(f ? `Selected ${f.name} (${Math.round(f.size / 1024)} KB). It was not uploaded. Indexing activates when storage and database connect.` : "");
                  }} />
              </label>
            </div>
          ) : null}
        </div>
      ) : null}

      {tab === "create" ? (
        <form onSubmit={submit} className="mt-5 space-y-4" noValidate>
          <div>
            <label className="text-sm font-semibold" htmlFor={`${slug}-title`}>Title</label>
            <input id={`${slug}-title`} value={title} onChange={(e) => setTitle(e.target.value)}
              className="surface mt-1 w-full rounded-xl px-4 py-3" placeholder={`New ${nav} item title`} />
            {errors.title ? <p className="mt-1 text-sm font-semibold text-[#981b2b]">{errors.title}</p> : null}
          </div>
          <div>
            <label className="text-sm font-semibold" htmlFor={`${slug}-detail`}>Detail</label>
            <textarea id={`${slug}-detail`} value={detail} onChange={(e) => setDetail(e.target.value)} rows={4}
              className="surface mt-1 w-full rounded-xl px-4 py-3" placeholder="Describe the item. No secrets, no real customer data." />
            {errors.detail ? <p className="mt-1 text-sm font-semibold text-[#981b2b]">{errors.detail}</p> : null}
          </div>
          <button type="submit" className="rounded-full bg-[#981b2b] px-6 py-3 font-bold text-white">Save local draft</button>
          <p className="muted text-xs">Validation is real. Saving is browser local only until the database connects; the API create endpoint returns the same honest status.</p>
        </form>
      ) : null}

      {tab === "api" ? (
        <div className="mt-5">
          <p className="muted text-sm">Live check of this module API endpoint. It returns source, freshness, last sync and missing sources.</p>
          <button onClick={checkApi} disabled={apiState === "loading"}
            className="mt-4 rounded-full bg-[#171a21] px-6 py-3 font-bold text-white disabled:opacity-60">
            {apiState === "loading" ? "Checking..." : "Check API status"}
          </button>
          {apiMessage ? <p className="mt-4 rounded-xl border border-dashed p-4 text-sm font-semibold" role="status">{apiMessage}</p> : null}
        </div>
      ) : null}
    </section>
  );
}
