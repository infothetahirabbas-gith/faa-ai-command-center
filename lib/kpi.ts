// Governed KPI layer: dashboard, reports and the AI assistant all calculate
// through these functions, so a number can never differ between surfaces.
// Every function returns null when its inputs are missing. Null renders as
// "Data unavailable", never as zero and never as an invented figure.

export type LeadRecord = {
  id: string;
  status: "generated" | "assigned" | "contacted" | "qualified" | "handed_over" | "booked" | "lost" | "invalid" | "duplicate";
  source: string;
  branchId?: string;
  employeeId?: string;
  createdAt: string;
};
export type BookingRecord = {
  id: string;
  status: "new" | "quoted" | "confirmed" | "completed" | "cancelled" | "refunded" | "on_hold";
  revenue: number | null;
  supplierCost: number | null;
  collected: number | null;
  branchId?: string;
  service?: string;
};
export type AdSpendRecord = { spend: number; impressions: number; clicks: number; leads: number };

const div = (a: number, b: number): number | null => (b === 0 ? null : a / b);

export const ctr = (clicks: number, impressions: number) => div(clicks, impressions);
export const cpc = (spend: number, clicks: number) => div(spend, clicks);
export const cpm = (spend: number, impressions: number) => {
  const r = div(spend, impressions);
  return r === null ? null : r * 1000;
};
export const costPerLead = (spend: number, leads: number) => div(spend, leads);
export const costPerQualifiedLead = (spend: number, qualified: number) => div(spend, qualified);
export const conversionRate = (converted: number, total: number) => div(converted, total);
export const roas = (revenue: number, spend: number) => div(revenue, spend);

/** Gross profit is revenue minus supplier cost. Never revenue alone. */
export function grossProfit(bookings: BookingRecord[]): number | null {
  const usable = bookings.filter((b) => b.revenue !== null && b.supplierCost !== null && (b.status === "confirmed" || b.status === "completed"));
  if (usable.length === 0) return null;
  return usable.reduce((sum, b) => sum + (b.revenue as number) - (b.supplierCost as number), 0);
}
export function totalRevenue(bookings: BookingRecord[]): number | null {
  const usable = bookings.filter((b) => b.revenue !== null && (b.status === "confirmed" || b.status === "completed"));
  if (usable.length === 0) return null;
  return usable.reduce((sum, b) => sum + (b.revenue as number), 0);
}
export function receivables(bookings: BookingRecord[]): number | null {
  const usable = bookings.filter((b) => b.revenue !== null && b.collected !== null && (b.status === "confirmed" || b.status === "completed"));
  if (usable.length === 0) return null;
  return usable.reduce((sum, b) => sum + Math.max(0, (b.revenue as number) - (b.collected as number)), 0);
}
export function leadFunnel(leads: LeadRecord[]) {
  const count = (s: LeadRecord["status"]) => leads.filter((l) => l.status === s).length;
  return {
    generated: leads.length,
    qualified: count("qualified") + count("handed_over") + count("booked"),
    handedOver: count("handed_over") + count("booked"),
    booked: count("booked"),
    lost: count("lost"),
    invalid: count("invalid"),
    duplicate: count("duplicate"),
    qualificationRate: conversionRate(count("qualified") + count("handed_over") + count("booked"), leads.length),
    bookingRate: conversionRate(count("booked"), leads.length),
  };
}
/** Leakage: qualified or handed over leads with no booking and no loss reason recorded as lost. */
export function leadLeakage(leads: LeadRecord[]): LeadRecord[] {
  return leads.filter((l) => l.status === "qualified" || l.status === "handed_over");
}
export function adSummary(rows: AdSpendRecord[]) {
  if (rows.length === 0) return null;
  const spend = rows.reduce((s, r) => s + r.spend, 0);
  const impressions = rows.reduce((s, r) => s + r.impressions, 0);
  const clicks = rows.reduce((s, r) => s + r.clicks, 0);
  const leads = rows.reduce((s, r) => s + r.leads, 0);
  return { spend, impressions, clicks, leads, ctr: ctr(clicks, impressions), cpc: cpc(spend, clicks), cpm: cpm(spend, impressions), cpl: costPerLead(spend, leads) };
}
export function formatKpi(value: number | null, kind: "number" | "currency" | "percent" = "number"): string {
  if (value === null || Number.isNaN(value)) return "Data unavailable";
  if (kind === "percent") return `${(value * 100).toFixed(1)}%`;
  if (kind === "currency") return value.toLocaleString("en-PK", { maximumFractionDigits: 0 });
  return value.toLocaleString("en-PK", { maximumFractionDigits: 2 });
}

export function netProfit(bookings: BookingRecord[], operatingExpenses: number | null, marketingSpend: number | null, commissions: number | null): number | null {
  const gp = grossProfit(bookings);
  if (gp === null || operatingExpenses === null || marketingSpend === null || commissions === null) return null;
  return gp - operatingExpenses - marketingSpend - commissions;
}
export function customerAcquisitionCost(marketingSpend: number | null, newCustomers: number | null): number | null {
  if (marketingSpend === null || newCustomers === null) return null;
  return div(marketingSpend, newCustomers);
}
export function followUpCompletion(completed: number | null, due: number | null): number | null {
  if (completed === null || due === null) return null;
  return div(completed, due);
}
/** Transparent role score: weighted achievement of approved targets only.
 *  Returns null when any input is missing. Never an invented rating. */
export function targetScore(metrics: { achieved: number | null; target: number | null; weight: number }[]): number | null {
  if (metrics.length === 0) return null;
  let weighted = 0; let weights = 0;
  for (const m of metrics) {
    if (m.achieved === null || m.target === null || m.target === 0) return null;
    weighted += Math.min(m.achieved / m.target, 1.2) * m.weight;
    weights += m.weight;
  }
  return weights === 0 ? null : Math.round((weighted / weights) * 100);
}
export const KPI_DEFINITIONS: Record<string, string> = {
  grossProfit: "Confirmed and completed booking revenue minus supplier cost. Quoted and cancelled excluded.",
  netProfit: "Gross profit minus marketing spend, commissions and operating expenses.",
  receivables: "Confirmed and completed revenue minus collected, floored at zero per booking.",
  costPerLead: "Ad spend divided by leads. Null when leads are zero or spend is missing.",
  costPerQualifiedLead: "Ad spend divided by qualified leads.",
  conversionRate: "Converted divided by total in the same governed cohort.",
  roas: "Attributed confirmed revenue divided by ad spend.",
  customerAcquisitionCost: "Marketing spend divided by new customers in the period.",
  leakage: "Qualified or handed over leads with no booking and no recorded loss.",
};
