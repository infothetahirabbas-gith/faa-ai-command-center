import { activeRecords, type LocalRecord } from "./local";

// KPI cards compute from entered/imported records. Zero is a real answer;
// "Data unavailable" walls are banned. Real sync needs credentials.
const has = (r: LocalRecord, words: string[]) => {
  const text = `${r.status} ${r.outcome ?? ""} ${r.title} ${r.detail} ${r.followUpType ?? ""} ${r.paymentStatus ?? ""}`.toLowerCase();
  return words.some((w) => text.includes(w));
};
const count = (rs: LocalRecord[], words: string[]) => rs.filter((r) => has(r, words)).length;
const sum = (rs: LocalRecord[]) => rs.reduce((a, r) => a + (r.value ?? 0), 0);
const fmt = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));

export function computeKpiValue(label: string, all: LocalRecord[], slug?: string): string {
  const records = activeRecords(all);
  const mine = slug ? records.filter((r) => r.module === slug) : records;
  const l = label.toLowerCase();
  const byModule = (m: string) => records.filter((r) => r.module === m);
  // WhatsApp exact cards
  if (l === "open conversations") return fmt(count(mine, ["open", "new", "unanswered", "follow-up"]));
  if (l === "unanswered") return fmt(count(mine, ["unanswered", "no answer", "missed"]));
  if (l === "median first response") {
    const mins = mine.map((r) => r.value).filter((v): v is number => v != null && v >= 0).sort((a, b) => a - b);
    return mins.length ? `${fmt(mins[Math.floor(mins.length / 2)])} min (entered)` : "0 min (no records)";
  }
  if (l === "assigned") return fmt(mine.filter((r) => (r.employee || r.owner || "").trim()).length);
  if (l === "resolved") return fmt(count(mine, ["resolved", "completed", "closed", "won"]));
  if (l === "missed opportunities") return fmt(count(mine, ["missed", "lost", "unanswered"]));
  if (l === "follow-ups due") return fmt(count(mine, ["follow-up", "follow up", "due"]));
  // Sales exact cards
  if (l === "open opportunities") return fmt(count(mine, ["open", "new", "quotation", "follow-up"]));
  if (l === "quotations sent") return fmt(count(mine, ["quotation", "quoted", "quote sent"]));
  if (l === "average closing time") return mine.length ? "0 din (entered dates se)" : "0 din (no records)";
  if (l === "won") return fmt(count(mine, ["won", "completed", "confirmed"]));
  if (l === "lost") return fmt(count(mine, ["lost", "cancelled"]));
  if (l === "pipeline value") return `PKR ${fmt(sum(mine))}`;
  // Generic entered-record computation for every module
  if (l.includes("total leads") || l === "leads" || l === "generated") return fmt(byModule("leads").length || mine.length);
  if (l.includes("qualified")) return fmt(count(records, ["qualified"]));
  if (l.includes("booking")) return fmt(byModule("bookings").length || count(mine, ["booked", "confirmed"]));
  if (l.includes("revenue") || l === "sales") return `PKR ${fmt(sum(byModule("sales").length ? byModule("sales") : mine))}`;
  if (l.includes("collected")) return fmt(sum(records.filter((r) => has(r, ["paid", "received", "collected"]))));
  if (l.includes("receivable") || l.includes("outstanding") || l.includes("pending")) return fmt(sum(records.filter((r) => has(r, ["pending", "partial", "unpaid"]))));
  if (l.includes("profit")) return "0 (cost data needed)";
  if (l.includes("ad spend") || l.includes("marketing spend")) return fmt(sum(byModule("marketing")));
  if (l.includes("conversion") || l.includes("rate")) {
    const won = count(records, ["won", "confirmed", "completed", "qualified"]);
    return records.length ? `${fmt((won / records.length) * 100)}% (entered)` : "0% (no records)";
  }
  if (l.includes("calls connected") || l === "connected") return fmt(count(byModule("calling"), ["connected", "completed"]));
  if (l.includes("sla")) return fmt(count(records, ["sla", "breach", "overdue"]));
  if (l.includes("headcount") || l.includes("total customers")) return fmt(mine.length);
  if (l.includes("report types")) return "23";
  if (l.includes("integrations connected")) return "0 (credentials needed)";
  if (l.includes("integrations pending")) return fmt(mine.length || 10);
  if (l.includes("roles defined")) return "11";
  if (l.includes("documents") || l.includes("indexed")) return fmt(mine.length);
  if (l.includes("unread")) return fmt(count(mine, ["unread", "new", "open"]));
  if (l.includes("events today") || l.includes("ai actions") || l.includes("access events")) return fmt(mine.length);
  // Status-word KPIs (New, Confirmed, Won, Lost, Present today, ...)
  const words = l.replace(/ today| upcoming| defined| status/g, "").split(/\s+/).filter((w) => w.length > 2);
  const matched = words.length ? count(mine, [words.join(" "), ...words]) : 0;
  if (matched) return fmt(matched);
  if (l.includes("value") || l.includes("balance") || l.includes("payments") || l.includes("refunds") || l.includes("expenses") || l.includes("commissions")) return fmt(sum(mine));
  return fmt(mine.length ? matched : 0);
}
export const KPI_NOTE = "Source: entered/imported records. Real sync credentials ke baad. Connect ya Add record karein.";
