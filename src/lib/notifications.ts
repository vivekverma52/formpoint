/**
 * notification-service shapes and helpers, shared by the header bell (browser) and the inbox and settings
 * pages (server). No server imports here.
 *
 *   GET  /notifications/inbox?unreadOnly=&limit=&offset=   caller's inbox, limit capped at 200
 *   POST /notifications/inbox/{id}/read                     mark one item read
 *   GET  /notifications/preferences                         caller's channel/category rows
 *   PUT  /notifications/preferences                         full replace
 *
 * ASSUMED SHAPES: the Microservices Reference lists these paths but not their JSON fields. Everything that
 * guesses a field name is in this file (readInbox, readPreferences, CATEGORIES, toPreferenceBody); check them
 * against the Java DTOs and adjust here only.
 */

export interface InboxItem {
  id: string;
  title: string;
  body: string | null;
  /** Same-site path to open, if the item has one. */
  link: string | null;
  category: string | null;
  read: boolean;
  createdAt: string | null;
}

export type Channel = "EMAIL" | "IN_APP" | "SMS" | "WHATSAPP" | "PUSH";
export interface Preference { category: string; channel: string; enabled: boolean }

type Raw = Record<string, unknown>;
const text = (...v: unknown[]) => { for (const x of v) if (typeof x === "string" && x.trim()) return x.trim(); return null; };
const rows = (raw: unknown): Raw[] => {
  const list = Array.isArray(raw) ? raw : raw && typeof raw === "object"
    ? ((raw as Raw).items ?? (raw as Raw).content ?? (raw as Raw).data ?? (raw as Raw).preferences)
    : null;
  return Array.isArray(list) ? list.filter((r): r is Raw => Boolean(r) && typeof r === "object") : [];
};

/** Only same-site paths: a notification can't send someone to another website. */
function sameSiteLink(v: string | null): string | null {
  if (!v) return null;
  if (v.startsWith("/") && !v.startsWith("//") && !v.startsWith("/\\")) return v;
  try {
    const u = new URL(v);
    return /(^|\.)formpoint\.(in|com)$/i.test(u.hostname) ? `${u.pathname}${u.search}${u.hash}` : null;
  } catch {
    return null;
  }
}

export function readInbox(raw: unknown): InboxItem[] {
  return rows(raw).flatMap((r) => {
    const rawId = r.id ?? r.inboxItemId ?? r.itemId;
    const id = typeof rawId === "string" || typeof rawId === "number" ? text(String(rawId)) : null;
    if (!id) return [];
    const readAt = r.readAt ?? r.read_at;
    return [{
      id,
      title: text(r.title, r.subject, r.heading) ?? "Notification",
      body: text(r.body, r.message, r.text, r.content),
      link: sameSiteLink(text(r.link, r.actionUrl, r.url, r.deepLink, r.href)),
      category: text(r.category, r.templateCode),
      read: r.read === true || r.isRead === true || (typeof readAt === "string" && readAt.length > 0),
      createdAt: text(r.createdAt, r.sentAt, r.created_at),
    }];
  });
}

export function readPreferences(raw: unknown): Preference[] {
  return rows(raw).flatMap((r) => {
    const category = text(r.category, r.categoryCode);
    const channel = text(r.channel, r.channelCode);
    if (!category || !channel) return [];
    return [{ category: category.toUpperCase(), channel: channel.toUpperCase(), enabled: r.enabled !== false && r.optedOut !== true && r.optIn !== false }];
  });
}

/**
 * Categories shown in settings. Only TRANSACTIONAL is named in the reference (it can't be switched off; the
 * server doesn't enforce that, so the UI must). The other two codes are ASSUMED; categories the server
 * returns that aren't listed here are shown too.
 */
export const CATEGORIES: { code: string; label: string; hint: string; locked?: boolean }[] = [
  { code: "TRANSACTIONAL", label: "Account and applications", hint: "Sign-in, payments, receipts and application status. Always on.", locked: true },
  { code: "REMINDER", label: "Deadlines and reminders", hint: "Form deadlines, exam dates and results for exams you follow." },
  { code: "MARKETING", label: "News and offers", hint: "College offers, scholarships and FormPoint updates." },
];

/** Channels with a working provider today (SMS, WhatsApp and push have none yet, so they're not offered). */
export const CHANNELS: { code: Channel; label: string }[] = [
  { code: "EMAIL", label: "Email" },
  { code: "IN_APP", label: "In FormPoint" },
];

export const prettyCode = (code: string) => code.charAt(0) + code.slice(1).toLowerCase().replace(/_/g, " ");

/** PUT body (ASSUMED: the list of rows, the same shape GET returns). */
export const toPreferenceBody = (prefs: Preference[]) => prefs;

/** "5 min ago", "Yesterday", "12 Mar". */
export function timeAgo(iso: string | null, now = Date.now()): string {
  if (!iso) return "";
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return "";
  const min = Math.round((now - t) / 60000);
  if (min < 1) return "Just now";
  if (min < 60) return `${min} min ago`;
  const h = Math.round(min / 60);
  if (h < 24) return `${h} h ago`;
  const d = Math.round(h / 24);
  if (d === 1) return "Yesterday";
  if (d < 7) return `${d} days ago`;
  return new Date(t).toLocaleDateString("en-IN", { day: "numeric", month: "short", ...(d > 300 ? { year: "numeric" } : {}) });
}
