"use client";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import ModuleWorkspace from "@/components/ModuleWorkspace";
import { CUSTOM_MODULES_KEY, type CustomModule } from "@/lib/expand";
import { loadJson } from "@/lib/local";

function CustomModulePage() {
  const params = useSearchParams();
  const slug = params.get("slug") ?? "";
  const [mod, setMod] = useState<CustomModule | null>(null);
  useEffect(() => {
    const modules = loadJson<CustomModule[]>(CUSTOM_MODULES_KEY, []);
    setMod(modules.find((m) => m.slug === slug) ?? null);
  }, [slug]);
  if (!slug) return <p className="surface rounded-2xl p-6 font-semibold">Custom module select karein Settings, Expand System se.</p>;
  return (
    <div className="space-y-6">
      <section>
        <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#0e7490]">Custom Module</p>
        <h1 className="mt-2 text-3xl font-extrabold">{mod ? `${mod.icon}: ${mod.name}` : "Custom module"}</h1>
        <p className="muted mt-2">Owner-created module. Records, search, reports, dashboard aur access mein automatically shamil hai. Local workspace data jab tak database connect na ho.</p>
      </section>
      <ModuleWorkspace slug={slug} nav={mod?.name ?? "Custom Module"} columns={[]} integrations={["Database"]} />
    </div>
  );
}
export default function Page() {
  return <Suspense fallback={<p className="surface rounded-2xl p-6">Loading custom module...</p>}><CustomModulePage /></Suspense>;
}
