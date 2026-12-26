import { envelope, json } from "@/lib/server/envelope";
export const dynamic = "force-dynamic";

// Refresh memory from the two public company sites. Server fetches public
// pages only, returns reachability and titles. Curated summarized facts in
// lib/knowledge.ts stay the memory; this proves sources are reachable and
// stamps the refresh. Source sites are never modified.
const PAGES = [
  "https://flyaviationtravel.com/", "https://flyaviationtravel.com/contact",
  "https://flyaviationtravel.com/company", "https://flyaviationtravel.com/umrah",
  "https://faatravel.vercel.app/",
];
export async function POST() {
  const results: { url: string; ok: boolean; status: number; title: string }[] = [];
  for (const url of PAGES) {
    try {
      const res = await fetch(url, { headers: { accept: "text/html" }, signal: AbortSignal.timeout(15000) });
      const html = await res.text();
      const title = (html.match(/<title[^>]*>([^<]+)<\/title>/i)?.[1] ?? "").trim().slice(0, 120);
      results.push({ url, ok: res.ok, status: res.status, title });
    } catch {
      results.push({ url, ok: false, status: 0, title: "" });
    }
  }
  const okCount = results.filter((r) => r.ok).length;
  return json(envelope({
    resource: "knowledge-refresh", status: okCount ? "ok" : "unavailable",
    data: { pages: results, refreshedAt: new Date().toISOString() },
    source: "flyaviationtravel.com and faatravel.vercel.app public pages",
    message: okCount
      ? `Memory refresh check: ${okCount}/${results.length} public pages reachable. Curated facts source aur fetched date ke saath Knowledge Brain mein hain.`
      : "Public pages reachable nahi hue, purani memory waisi ki waisi hai, kuch invent nahi kiya gaya.",
    missingSources: okCount ? [] : ["flyaviationtravel.com", "faatravel.vercel.app"],
  }));
}
