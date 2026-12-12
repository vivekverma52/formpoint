"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { readInbox, timeAgo, type InboxItem } from "@/lib/notifications";
import s from "./NotificationBell.module.css";

const LIMIT = 20;
const SHOWN = 6;

/**
 * Header bell for signed-in users (rendered by AccountButton): unread count plus the latest unread items.
 * Hidden entirely while the inbox can't be loaded (e.g. notification-service not configured yet).
 * Re-checks on navigation and when the tab becomes visible again.
 */
export function NotificationBell() {
  const [items, setItems] = useState<InboxItem[] | null>(null);
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const wrap = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  const load = useCallback(() => {
    fetch(`/api/notifications/inbox?unreadOnly=true&limit=${LIMIT}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((d) => setItems(readInbox(d).filter((i) => !i.read)))
      .catch(() => setItems(null));
  }, []);

  useEffect(() => { load(); setOpen(false); }, [pathname, load]);
  useEffect(() => {
    const onVisible = () => { if (document.visibilityState === "visible") load(); };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [load]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => { if (!wrap.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); button.current?.focus(); } };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("pointerdown", onDown); document.removeEventListener("keydown", onKey); };
  }, [open]);

  const markRead = (id: string) => {
    setItems((list) => list?.filter((i) => i.id !== id) ?? null);
    fetch(`/api/notifications/inbox/${encodeURIComponent(id)}/read`, { method: "POST", keepalive: true }).catch(() => undefined);
  };

  if (items === null) return null;
  const n = items.length;
  const count = n >= LIMIT ? `${LIMIT - 1}+` : n > 9 ? "9+" : String(n);

  return (
    <div className={s.wrap} ref={wrap}>
      <button
        ref={button} type="button" className={s.bell} onClick={() => setOpen((o) => !o)}
        aria-expanded={open} aria-controls={panelId} aria-label={n ? `Notifications, ${n} unread` : "Notifications"}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M6 16V11a6 6 0 1 1 12 0v5l2 2H4z" /><path d="M10 21h4" />
        </svg>
        {n > 0 && <span className={s.badge} aria-hidden>{count}</span>}
      </button>
      {open && (
        <div id={panelId} className={s.panel} role="region" aria-label="Notifications">
          <div className={s.head}><strong>Notifications</strong>{n > 0 && <span>{n >= LIMIT ? `${LIMIT - 1}+` : n} unread</span>}</div>
          {n === 0 ? (
            <p className={s.empty}>You&apos;re all caught up.</p>
          ) : (
            <ul className={s.list}>
              {items.slice(0, SHOWN).map((i) => (
                <li key={i.id}>
                  <Link href={i.link ?? "/notifications"} className={s.item} onClick={() => { markRead(i.id); setOpen(false); }}>
                    <span className={s.dot} aria-hidden />
                    <span className={s.text}>
                      <span className={s.title}>{i.title}</span>
                      {i.body && <span className={s.body}>{i.body}</span>}
                      <span className={s.time}>{timeAgo(i.createdAt)}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <Link href="/notifications" className={s.all} onClick={() => setOpen(false)}>See all notifications</Link>
        </div>
      )}
    </div>
  );
}
