import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Button } from "@/components/ui";
import { ApiError, backendFetch } from "@/lib/backend/services";
import { getAccessToken } from "@/lib/backend/session";
import { prettyCode, readInbox, timeAgo, type InboxItem } from "@/lib/notifications";
import { markAllReadAction, markReadAction } from "./actions";
import s from "./notifications.module.css";

export const metadata: Metadata = { title: "Notifications", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const PAGE = 20;
type Props = { searchParams: Promise<{ show?: string; page?: string }> };

/** In-app inbox (notification-service GET /notifications/inbox). Middleware guarantees a session. */
export default async function NotificationsPage({ searchParams }: Props) {
  const token = await getAccessToken();
  if (!token) redirect("/login?next=/notifications");
  const sp = await searchParams;
  const unreadOnly = sp.show === "unread";
  const page = Math.max(1, Math.min(500, Number.parseInt(sp.page ?? "1", 10) || 1));

  let items: InboxItem[] | null = null;
  let unavailable = false;
  try {
    // One extra row tells us whether there's an older page.
    const raw = await backendFetch<unknown>("notification", `/notifications/inbox?unreadOnly=${unreadOnly}&limit=${PAGE + 1}&offset=${(page - 1) * PAGE}`, { token });
    items = readInbox(raw);
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) redirect("/login?next=/notifications");
    unavailable = true;
  }
  const more = (items?.length ?? 0) > PAGE;
  const shown = items?.slice(0, PAGE) ?? [];
  const unreadIds = shown.filter((i) => !i.read).map((i) => i.id);
  const href = (p: { show?: boolean; page?: number }) => {
    const q = new URLSearchParams();
    if (p.show ?? unreadOnly) q.set("show", "unread");
    if ((p.page ?? 1) > 1) q.set("page", String(p.page));
    const str = q.toString();
    return `/notifications${str ? `?${str}` : ""}`;
  };

  return (
    <div className={s.page}>
      <div className={s.head}>
        <div>
          <h1>Notifications</h1>
          <p>Updates on your account, applications and the exams you follow.</p>
        </div>
        <Button href="/account/notifications" variant="outline" size="sm">Settings</Button>
      </div>

      <div className={s.bar}>
        <nav className={s.tabs} aria-label="Filter notifications">
          <Link href={href({ show: false })} aria-current={!unreadOnly ? "page" : undefined}>All</Link>
          <Link href={href({ show: true })} aria-current={unreadOnly ? "page" : undefined}>Unread</Link>
        </nav>
        {unreadIds.length > 0 && (
          <form action={markAllReadAction}>
            {unreadIds.map((id) => <input key={id} type="hidden" name="id" value={id} />)}
            <Button type="submit" variant="ghost" size="sm">Mark all as read</Button>
          </form>
        )}
      </div>

      {unavailable ? (
        <p className={s.empty}>Notifications aren&apos;t available right now. Please check back in a little while.</p>
      ) : shown.length === 0 ? (
        <p className={s.empty}>{unreadOnly ? "No unread notifications. You're all caught up." : page > 1 ? "No older notifications." : "No notifications yet. Updates about your applications will appear here."}</p>
      ) : (
        <ul className={s.list}>
          {shown.map((i) => (
            <li key={i.id} className={s.item} data-unread={!i.read || undefined}>
              <span className={s.dot} aria-hidden />
              <div className={s.text}>
                <div className={s.title}>
                  {i.link ? <Link href={i.link}>{i.title}</Link> : i.title}
                  {!i.read && <span className="sr-only"> (unread)</span>}
                </div>
                {i.body && <p className={s.body}>{i.body}</p>}
                <div className={s.meta}>{[timeAgo(i.createdAt), i.category && prettyCode(i.category)].filter(Boolean).join(" · ")}</div>
              </div>
              {!i.read && (
                <form action={markReadAction}>
                  <input type="hidden" name="id" value={i.id} />
                  <button type="submit" className={s.markBtn}>Mark read</button>
                </form>
              )}
            </li>
          ))}
        </ul>
      )}

      {(page > 1 || more) && (
        <nav className={s.pager} aria-label="More notifications">
          {page > 1 ? <Link href={href({ page: page - 1 })}>← Newer</Link> : <span />}
          {more && <Link href={href({ page: page + 1 })}>Older →</Link>}
        </nav>
      )}
    </div>
  );
}
