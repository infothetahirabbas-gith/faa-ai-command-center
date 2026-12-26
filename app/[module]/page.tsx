import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { MODULES, REPORT_TYPES } from "@/lib/modules";
import { INTEGRATIONS } from "@/lib/integrations";
import { AUTH_STATUS, ROLE_PERMISSIONS } from "@/lib/auth";
import { EmptyState, Freshness } from "@/components/ui";
import ModuleWorkspace from "@/components/ModuleWorkspace";
import ModuleKpis from "@/components/ModuleKpis";

export function generateStaticParams() {
  return MODULES.map((m) => ({ module: m.slug }));
}
export async function generateMetadata({ params }: { params: Promise<{ module: string }> }): Promise<Metadata> {
  const { module } = await params;
  const def = MODULES.find((m) => m.slug === module);
  return def
    ? { title: `${def.title} | FAA AI Command Center`, description: def.purpose }
    : { title: "FAA AI Command Center" };
}

export default async function ModulePage({ params }: { params: Promise<{ module: string }> }) {
  const { module } = await params;
  const def = MODULES.find((m) => m.slug === module);
  if (!def) notFound();
  return (
    <div className="space-y-8">
      <section>
        <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#0e7490]">{def.nav}</p>
        <h1 className="mt-2 text-3xl font-extrabold sm:text-4xl">{def.title}</h1>
        <p className="muted mt-3 max-w-3xl">{def.purpose}</p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Freshness text={def.freshness} />
          <a href={`/${def.slug}/?open=${def.slug === "whatsapp" ? "connect" : def.slug === "communication" ? "email" : def.slug === "settings" || def.slug === "security" ? "access" : def.slug === "knowledge" ? "memory" : def.slug === "intelligence" ? "ai" : "create"}#workspace`} className="rounded-full bg-[#0e7490] px-5 py-2 text-sm font-bold text-white">{def.slug === "whatsapp" ? "Connect WhatsApp" : def.slug === "communication" ? "Connect Email + Unread" : def.slug === "settings" || def.slug === "security" ? "Give Access" : def.slug === "employees" ? "+ Add Employee / GM / Super Admin" : `+ Add / Open ${def.nav}`}</a>
          <Link href="/assistant/" className="surface rounded-full px-5 py-2 text-sm font-bold">Ask the AI about {def.nav}</Link>
        </div>
      </section>

      <ModuleWorkspace slug={def.slug} nav={def.nav} columns={def.columns} integrations={def.integrations} />

      <section aria-label="Module KPIs">
        <h2 className="mb-4 text-xl font-extrabold">Key indicators</h2>
<ModuleKpis slug={def.slug} kpis={def.kpis} />
      </section>

      {def.sections.map((s) => (
        <section key={s.heading} className="surface rounded-2xl p-6">
          <h2 className="text-lg font-extrabold">{s.heading}</h2>
          {def.slug === "reports" && s.heading.startsWith("23") ? (
            <ol className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {REPORT_TYPES.map((r, i) => (
                <li key={r} className="surface rounded-xl px-4 py-3 text-sm font-semibold">{i + 1}. {r}</li>
              ))}
            </ol>
          ) : (
            <ul className="muted mt-3 list-disc space-y-2 pl-5">
              {s.items.map((item) => <li key={item}>{item}</li>)}
            </ul>
          )}
        </section>
      ))}


      {def.slug === "settings" ? (
        <>
          <section className="surface overflow-x-auto rounded-2xl p-6">
            <h2 className="text-lg font-extrabold">Integrations: actual status</h2>
            <table className="mt-4 w-full min-w-[760px] text-left text-sm">
              <thead>
                <tr>
                  <th className="border-b px-3 py-2 font-extrabold">Integration</th>
                  <th className="border-b px-3 py-2 font-extrabold">Status</th>
                  <th className="border-b px-3 py-2 font-extrabold">Last sync</th>
                  <th className="border-b px-3 py-2 font-extrabold">Environment variables</th>
                  <th className="border-b px-3 py-2 font-extrabold">Owner must provide</th>
                </tr>
              </thead>
              <tbody>
                {INTEGRATIONS.map((i) => (
                  <tr key={i.id}>
                    <td className="border-b px-3 py-3"><strong>{i.name}</strong><br /><span className="muted">{i.purpose}</span></td>
                    <td className="border-b px-3 py-3 font-bold text-[#0e7490]">Not connected</td>
                    <td className="border-b px-3 py-3">{i.lastSync}</td>
                    <td className="border-b px-3 py-3"><code className="text-xs">{i.envVars.join(", ")}</code></td>
                    <td className="border-b px-3 py-3">{i.ownerMustProvide}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
          <section className="surface rounded-2xl p-6">
            <h2 className="text-lg font-extrabold">Authentication and RBAC</h2>
            <p className="muted mt-2">{AUTH_STATUS} The permission model below is scaffolded in code and will be enforced server side with secure sessions, MFA, branch scoping, session expiry, rate limiting and audit logs once credentials connect. Voice is never sole authentication.</p>
            <ul className="mt-4 grid gap-2 sm:grid-cols-2">
              {Object.entries(ROLE_PERMISSIONS).map(([role, perms]) => (
                <li key={role} className="surface rounded-xl px-4 py-3 text-sm"><strong className="capitalize">{role.replace("_", " ")}</strong><br /><span className="muted">{perms.join(", ")}</span></li>
              ))}
            </ul>
          </section>
        </>
      ) : (
        <EmptyState
          title="Connect this module"
          body={`Required: ${def.integrations.join(", ")}. Until then this module shows structure and governed KPI definitions only, with no invented numbers and no simulated sync.`}
          href="/settings/"
          cta="Open Settings and Integrations"
        />
      )}
    </div>
  );
}
