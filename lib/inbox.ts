// Inbox Agent: WhatsApp + Email unread summary and approval-gated replies.
// Never auto-sends. Sent status only after provider confirmation; opening
// wa.me or mailto is labelled opened, never sent.
import type { LocalRecord } from "./local";
export type InboxItem = {
  id: string; channel: "WhatsApp" | "Email"; sender: string; contact: string;
  preview: string; time: string; unread: boolean; important: boolean; status: string;
};
export function inboxItems(records: LocalRecord[]): InboxItem[] {
  const items: InboxItem[] = [];
  for (const r of records) {
    if (r.deletedAt) continue;
    const isWhatsApp = r.module === "whatsapp";
    const isEmail = r.module === "communication" && /email|mail/i.test(`${(r.service ?? "")} ${r.title} ${r.detail}`);
    if (!isWhatsApp && !isEmail) continue;
    const unread = ["New", "Open", "Unanswered", "Unread"].includes(r.status);
    items.push({
      id: r.id, channel: isWhatsApp ? "WhatsApp" : "Email",
      sender: r.title || "Unknown sender", contact: isWhatsApp ? (r.phone || "") : (r.email || ""),
      preview: (r.detail || r.service || "").slice(0, 140), time: r.updatedAt || r.createdAt,
      unread, important: /urgent|high|important/i.test(`${r.priority ?? ""} ${r.detail}`) || r.status === "Unanswered",
      status: r.status,
    });
  }
  return items.sort((a, b) => Number(b.important) - Number(a.important) || b.time.localeCompare(a.time));
}
export function unreadSummary(items: InboxItem[]): string {
  const unread = items.filter((i) => i.unread);
  if (!items.length) return "Inbox khaali hai: abhi koi WhatsApp ya email record system mein nahi. Connect WhatsApp ya Connect Email se real messages aayenge, ya manually record add karein. Main koi message invent nahi karunga.";
  if (!unread.length) return `Kul ${items.length} messages hain aur unread 0 hain. Sab parhay hue hain, koi reply pending nahi.`;
  const wa = unread.filter((i) => i.channel === "WhatsApp").length;
  const em = unread.filter((i) => i.channel === "Email").length;
  const important = unread.filter((i) => i.important);
  const list = unread.slice(0, 8).map((i, n) => `${n + 1}. ${i.channel}, ${i.sender}${i.contact ? ` (${i.contact})` : ""}, status ${i.status}${i.preview ? `, preview: ${i.preview}` : ""}`).join(" ");
  return `Unread kul ${unread.length} hain: WhatsApp ${wa}, Email ${em}. Important pehle ${important.length} hain. Tafseel: ${list} Reply bhejne se pehle main exact recipient aur exact message dikha kar aap ki approval lunga, auto-send kabhi nahi hoga.`;
}
export type ReplyDraft = { itemId: string; channel: "WhatsApp" | "Email"; recipient: string; contact: string; message: string; approved: boolean };
export function canSendReply(draft: ReplyDraft): { ok: boolean; reason: string } {
  if (!draft.approved) return { ok: false, reason: "Approval zaroori hai: exact recipient aur exact message approve karein, phir hi send hoga." };
  if (!draft.contact.trim()) return { ok: false, reason: "Recipient ka WhatsApp number ya email missing hai, pehle contact add karein." };
  if (draft.message.trim().length < 2) return { ok: false, reason: "Reply message khaali hai, pehle message likhein ya voice se bolain." };
  return { ok: true, reason: "Approved hai, provider mein khul jayega. Sent tab hi mana jayega jab provider confirm kare." };
}
export function replyLink(draft: ReplyDraft): string {
  if (draft.channel === "WhatsApp") {
    const digits = draft.contact.replace(/[^\d]/g, "");
    return `https://wa.me/${digits}?text=${encodeURIComponent(draft.message)}`;
  }
  return `mailto:${draft.contact}?subject=${encodeURIComponent("Reply from Fly Aviation Travel")}&body=${encodeURIComponent(draft.message)}`;
}
