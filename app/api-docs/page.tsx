const ENDPOINTS = [
  ["GET /api/health/", "System health and honest connection status"],
  ["GET /api/integrations/", "Integration status, last sync, missing sources"],
  ["GET, POST /api/leads/ and other collections", "leads, customers, employees, bookings, finance, marketing, calling, whatsapp, sales, branches, hr, knowledge, communication, automation, notifications, reports, audit, tasks"],
  ["POST /api/assistant/", "Governed assistant command, English and Roman Urdu"],
  ["GET, POST /api/ai/analyze/", "Gemini status boolean and governed data analysis, server key only"],
  ["GET, POST /api/whatsapp/webhook/", "WhatsApp webhook verification and events, not_configured until Meta credentials"],
  ["GET /api/search/?q=", "Permission aware search envelope"],
  ["GET /api/intelligence/", "AI Business Intelligence status"],
  ["GET /api/security/", "Roles, permissions including Super Admin, branch scope"],
];
export default function ApiDocsPage() {
  return (
    <div className="space-y-6">
      <section>
        <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#981b2b]">API and Webhooks</p>
        <h1 className="mt-2 text-3xl font-extrabold">API / Webhook Docs</h1>
        <p className="muted mt-2 max-w-3xl">Har response envelope mein status, source, freshness, lastSync, recordsAnalyzed aur missingSources hota hai. Secrets kabhi response, export ya log mein nahi aate. Expand System guide repo docs/EXPANSION.md mein hai.</p>
      </section>
      <section className="surface rounded-2xl p-6">
        <div className="overflow-x-auto"><table className="w-full min-w-[640px] text-left text-sm">
          <thead><tr><th className="border-b px-3 py-2">Endpoint</th><th className="border-b px-3 py-2">Purpose</th></tr></thead>
          <tbody>{ENDPOINTS.map(([a, b]) => <tr key={a}><td className="border-b px-3 py-3 font-bold">{a}</td><td className="border-b px-3 py-3">{b}</td></tr>)}</tbody>
        </table></div>
      </section>
    </div>
  );
}
