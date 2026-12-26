// Company Knowledge Brain memory, trained from the two public company sites.
// Facts are summarized, never copied in large verbatim blocks. Every fact
// carries its source URL and fetched date. Conflicts are shown side by
// side with sources, never silently picked.
export const MEMORY_KEY = "faa-company-memory-v1";
export const MEMORY_REFRESH_KEY = "faa-company-memory-refresh-v1";
export type MemoryFact = {
  id: string; topic: string; fact: string; source: string; sourceUrl: string; fetchedAt: string;
};
const FLY = "flyaviationtravel.com";
const FAA = "faatravel.vercel.app";
const DATE = "2026-12-26";
export const SEED_FACTS: MemoryFact[] = [
  { id: "seed-company", topic: "company", fact: "Fly Aviation Travel (Pvt) Ltd IATA accredited travel company hai, Lahore based, aik decade se zyada se operating.", source: FLY, sourceUrl: "https://flyaviationtravel.com/", fetchedAt: DATE },
  { id: "seed-since", topic: "company", fact: "Company since 2015 operate kar rahi hai, headquarter Lahore mein hai.", source: FAA, sourceUrl: "https://faatravel.vercel.app/", fetchedAt: DATE },
  { id: "seed-dropbox", topic: "visa", fact: "Thailand aur Indonesia visa ke authorized drop-box services Lahore mein available hain.", source: FLY, sourceUrl: "https://flyaviationtravel.com/company", fetchedAt: DATE },
  { id: "seed-dropbox-2", topic: "visa", fact: "Thailand aur Indonesia drop-box authorized provider hai, visa documentation guidance ke saath.", source: FAA, sourceUrl: "https://faatravel.vercel.app/", fetchedAt: DATE },
  { id: "seed-services", topic: "services", fact: "Main services: Visa Services, Umrah Packages, Flight Booking, International Tours, Hotel Booking aur Travel Insurance.", source: FAA, sourceUrl: "https://faatravel.vercel.app/", fetchedAt: DATE },
  { id: "seed-visa-destinations", topic: "visa", fact: "Visa services 19 destinations ke liye hain, popular Thailand, Indonesia, Malaysia, Singapore, Sri Lanka, Cambodia, Vietnam, Azerbaijan aur Kenya.", source: FAA, sourceUrl: "https://faatravel.vercel.app/", fetchedAt: DATE },
  { id: "seed-umrah", topic: "umrah", fact: "Umrah packages Economy, Star aur 5-Star Premium categories mein hain, Makkah aur Madinah hotel aur transport assistance ke saath.", source: FLY, sourceUrl: "https://flyaviationtravel.com/umrah", fetchedAt: DATE },
  { id: "seed-umrah-2", topic: "umrah", fact: "Umrah Economy, 4-star, 5-star, Ramadan aur customized journeys, 15, 21 aur 28 din durations ke saath.", source: FAA, sourceUrl: "https://faatravel.vercel.app/", fetchedAt: DATE },
  { id: "seed-flights", topic: "flights", fact: "Domestic, international aur group flight ticketing, reissuance aur travel management, airline aur GDS partnerships ke saath.", source: FLY, sourceUrl: "https://flyaviationtravel.com/", fetchedAt: DATE },
  { id: "seed-tours", topic: "tours", fact: "International tours Azerbaijan, Thailand, Malaysia, Singapore, Indonesia, Sri Lanka, Dubai aur custom routes par hain.", source: FAA, sourceUrl: "https://faatravel.vercel.app/", fetchedAt: DATE },
  { id: "seed-contact", topic: "contact", fact: "Call ya WhatsApp number 03111-248-111 hai.", source: FLY, sourceUrl: "https://flyaviationtravel.com/contact", fetchedAt: DATE },
  { id: "seed-contact-2", topic: "contact", fact: "Call ya WhatsApp 03111-248-111, online booking eBooking.pk se bhi hoti hai.", source: FAA, sourceUrl: "https://faatravel.vercel.app/", fetchedAt: DATE },
  { id: "seed-branches-fly", topic: "branches", fact: "Contact page par 8 offices published hain: Head Office DHA Lahore, Shimla Hill Davis Road, Kalma Chowk Century Tower, Liberty Big City Plaza, Islamabad Blue Area, Rahim Yar Khan, United States New York, United Kingdom Sheffield.", source: FLY, sourceUrl: "https://flyaviationtravel.com/contact", fetchedAt: DATE },
  { id: "seed-branches-faa", topic: "branches", fact: "Branches list mein wahi 8 offices hain: DHA, Shimla Hill, Kalma Chowk, Liberty, Islamabad, Rahim Yar Khan, United States New York, United Kingdom Sheffield.", source: FAA, sourceUrl: "https://faatravel.vercel.app/", fetchedAt: DATE },
  { id: "seed-head-office", topic: "branches", fact: "Head Office address: 148 G-Block, Commercial Area, Phase-I, DHA, Lahore, Pakistan.", source: FLY, sourceUrl: "https://flyaviationtravel.com/contact", fetchedAt: DATE },
  { id: "seed-us-uk", topic: "branches", fact: "USA office New York, phone +1 (917) 254-6569. UK office Sheffield, phone +44 7427 466777.", source: FLY, sourceUrl: "https://flyaviationtravel.com/contact", fetchedAt: DATE },
  { id: "seed-faq-booking", topic: "faq", fact: "Booking start karne ke liye WhatsApp inquiry ya branch visit, team requirements, availability aur price pehle confirm karti hai.", source: FAA, sourceUrl: "https://faatravel.vercel.app/", fetchedAt: DATE },
  { id: "seed-faq-visa", topic: "faq", fact: "Visa approval koi agency guarantee nahi kar sakti, decision embassy ya immigration authority ka hota hai.", source: FAA, sourceUrl: "https://faatravel.vercel.app/", fetchedAt: DATE },
  { id: "seed-branch-conflict", topic: "branches-conflict", fact: "PRD mein 6 branches ka zikr hai jabke dono public sites par 8 offices published hain. Owner confirmation tak dono baatein source ke saath dikhayi jati hain, khud se pick nahi ki jati.", source: "PRD vs public sites", sourceUrl: "https://flyaviationtravel.com/contact", fetchedAt: DATE },
];
export function mergeFacts(existing: MemoryFact[], incoming: MemoryFact[]): MemoryFact[] {
  const seen = new Set(existing.map((f) => `${f.topic}|${f.fact.toLowerCase()}|${f.source}`));
  const out = [...existing];
  for (const fact of incoming) {
    const key = `${fact.topic}|${fact.fact.toLowerCase()}|${fact.source}`;
    if (!seen.has(key)) { seen.add(key); out.push(fact); }
  }
  return out;
}
export function memoryStats(facts: MemoryFact[]): { total: number; bySource: Record<string, number>; lastFetched: string } {
  const bySource: Record<string, number> = {};
  let lastFetched = "";
  for (const f of facts) { bySource[f.source] = (bySource[f.source] ?? 0) + 1; if (f.fetchedAt > lastFetched) lastFetched = f.fetchedAt; }
  return { total: facts.length, bySource, lastFetched };
}
export function findConflicts(facts: MemoryFact[]): { topic: string; facts: MemoryFact[] }[] {
  const byTopic = new Map<string, MemoryFact[]>();
  for (const f of facts) byTopic.set(f.topic, [...(byTopic.get(f.topic) ?? []), f]);
  return [...byTopic.entries()]
    .filter(([topic, list]) => topic.includes("conflict") || new Set(list.map((f) => f.source)).size > 1 && topic === "branches")
    .map(([topic, list]) => ({ topic, facts: list }));
}
const TOPIC_WORDS: Record<string, string[]> = {
  branches: ["branch", "office", "address", "dha", "lahore office", "islamabad"],
  contact: ["number", "phone", "whatsapp number", "contact", "call"],
  services: ["service", "services", "kya kya", "offer"],
  visa: ["visa", "drop-box", "dropbox", "thailand", "indonesia"],
  umrah: ["umrah"],
  flights: ["flight", "ticket"],
  tours: ["tour", "holiday", "package"],
  company: ["company", "iata", "since", "kab se", "about"],
  faq: ["booking kaise", "guarantee", "start"],
};
export function knowledgeAnswer(question: string, facts: MemoryFact[] = SEED_FACTS): string | null {
  const low = question.toLowerCase();
  const topics = Object.entries(TOPIC_WORDS).filter(([, words]) => words.some((w) => low.includes(w))).map(([t]) => t);
  if (!topics.length && !/(fly aviation|company|faa)/.test(low)) return null;
  const matched = facts.filter((f) => topics.includes(f.topic) || (topics.includes("branches") && f.topic === "branches-conflict"));
  const chosen = (matched.length ? matched : facts.filter((f) => f.topic === "company")).slice(0, 6);
  if (!chosen.length) return null;
  const lines = chosen.map((f) => `${f.fact} (Source: ${f.source}, ${f.sourceUrl}, fetched ${f.fetchedAt})`);
  return `Roman Urdu mein verified info, sirf public sites se, invent kuch nahi: ${lines.join(" ")} Prices, availability aur visa decision hamesha team aur embassy se confirm hoga.`;
}
