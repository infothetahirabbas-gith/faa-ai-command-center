import Link from "next/link";

export function KpiCard({ label, value = "0", note = "Source: entered/imported records. Real sync credentials ke baad.", href, cta, actionHref }: {
  label: string; value?: string; note?: string; href?: string; cta?: string; actionHref?: string;
}) {
  const body = (<>
      <p className="muted text-xs font-bold uppercase tracking-wide">{label}</p>
      <p className="mt-2 text-2xl font-extrabold">{value}</p>
      <p className="muted mt-1 text-xs">{note}</p>
  </>);
  return (
    <article className="surface fade-up rounded-2xl p-4">
      {href ? <a href={href} aria-label={`${label} filtered list dekhein`}>{body}</a> : body}
      {cta ? <a href={actionHref ?? href} className="mt-2 inline-block text-xs font-extrabold text-[#981b2b]">{cta} →</a> : null}
    </article>
  );
}

export function EmptyState({ title, body, href, cta }: { title: string; body: string; href?: string; cta?: string }) {
  return (
    <section className="surface rounded-2xl border-dashed p-6 text-center">
      <h2 className="text-lg font-extrabold">{title}</h2>
      <p className="muted mx-auto mt-2 max-w-2xl text-sm">{body}</p>
      {href && cta ? (
        <Link href={href} className="mt-4 inline-block rounded-full bg-[#981b2b] px-5 py-2.5 text-sm font-bold text-white">{cta}</Link>
      ) : null}
    </section>
  );
}

export function Freshness({ text }: { text: string }) {
  return (
    <p className="surface inline-block rounded-full px-4 py-2 text-xs font-bold">
      <span className="mr-2 inline-block h-2.5 w-2.5 rounded-full bg-[#c9a227]" aria-hidden="true" />
      Data freshness: {text}
    </p>
  );
}
