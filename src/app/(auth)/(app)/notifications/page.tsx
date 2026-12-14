import { BellOff, CheckCheck, ChevronLeft, ChevronRight, Inbox, Settings2 } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/app-shell/PageHeader";
import { Alert } from "@/components/shadcn/alert";
import { Badge } from "@/components/shadcn/badge";
import { Button, ButtonLink } from "@/components/shadcn/button";
import { FadeIn, Stagger, StaggerLi } from "@/components/shadcn/motion";
import { ApiError, backendFetch } from "@/lib/backend/services";
import { getAccessToken } from "@/lib/backend/session";
import { prettyCode, readInbox, timeAgo, type InboxItem } from "@/lib/notifications";
import { cn } from "@/lib/utils";
import { FilterTabs } from "./FilterTabs";
import { markAllReadAction, markReadAction } from "./actions";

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
    <div className="grid gap-5">
      <PageHeader eyebrow="Inbox" title="Notifications" description="Updates on your account, applications and the exams you follow." className="mb-1"
        actions={<ButtonLink href="/account/notifications" variant="outline" size="sm"><Settings2 aria-hidden /> Settings</ButtonLink>} />

      <FadeIn delay={0.05} className="flex flex-wrap items-center justify-between gap-3">
        <FilterTabs tabs={[{ href: href({ show: false, page: 1 }), label: "All", active: !unreadOnly }, { href: href({ show: true, page: 1 }), label: "Unread", active: unreadOnly }]} />
        {unreadIds.length > 0 && (
          <form action={markAllReadAction}>
            {unreadIds.map((id) => <input key={id} type="hidden" name="id" value={id} />)}
            <Button type="submit" variant="ghost" size="sm"><CheckCheck aria-hidden /> Mark all as read</Button>
          </form>
        )}
      </FadeIn>

      {unavailable ? (
        <Alert tone="warning">Notifications aren&apos;t available right now. Please check back in a little while.</Alert>
      ) : shown.length === 0 ? (
        <FadeIn delay={0.1} className="grid place-items-center gap-3 rounded-3xl border border-dashed border-border bg-card px-6 py-16 text-center">
          <span className="grid size-16 place-items-center rounded-2xl bg-muted text-muted-foreground">
            {unreadOnly ? <CheckCheck className="size-7" aria-hidden /> : page > 1 ? <BellOff className="size-7" aria-hidden /> : <Inbox className="size-7" aria-hidden />}
          </span>
          <p className="m-0 text-lg font-semibold text-foreground">{unreadOnly ? "You're all caught up" : page > 1 ? "No older notifications" : "No notifications yet"}</p>
          <p className="m-0 max-w-sm text-sm text-muted-foreground">{unreadOnly ? "No unread notifications." : "Updates about your applications will appear here."}</p>
        </FadeIn>
      ) : (
        <Stagger className="grid gap-2" delay={0.08} gap={0.04}>
          {shown.map((i) => (
            <StaggerLi key={i.id} className={cn("group relative flex list-none gap-3.5 rounded-2xl border p-4 transition-colors",
              i.read ? "border-border bg-card" : "border-primary/30 bg-primary/5")}>
              <span className={cn("mt-1.5 size-2.5 shrink-0 rounded-full", i.read ? "bg-transparent ring-1 ring-border" : "bg-primary shadow-[0_0_0_4px] shadow-primary/20")} aria-hidden />
              <div className="min-w-0 flex-1">
                <p className={cn("m-0 text-[15px] text-foreground", !i.read && "font-semibold")}>
                  {i.link ? <Link href={i.link} className="hover:text-primary hover:underline">{i.title}</Link> : i.title}
                  {!i.read && <span className="sr-only"> (unread)</span>}
                </p>
                {i.body && <p className="m-0 mt-1 text-sm leading-relaxed text-muted-foreground">{i.body}</p>}
                <p className="m-0 mt-2 flex flex-wrap items-center gap-2 text-[12.5px] text-faint">
                  {timeAgo(i.createdAt)}
                  {i.category && <Badge variant="outline">{prettyCode(i.category)}</Badge>}
                </p>
              </div>
              {!i.read && (
                <form action={markReadAction} className="self-center">
                  <input type="hidden" name="id" value={i.id} />
                  <Button type="submit" variant="ghost" size="sm">Mark read</Button>
                </form>
              )}
            </StaggerLi>
          ))}
        </Stagger>
      )}

      {(page > 1 || more) && (
        <nav className="flex items-center justify-between" aria-label="More notifications">
          {page > 1 ? <ButtonLink href={href({ page: page - 1 })} variant="outline" size="sm"><ChevronLeft aria-hidden /> Newer</ButtonLink> : <span />}
          {more && <ButtonLink href={href({ page: page + 1 })} variant="outline" size="sm">Older <ChevronRight aria-hidden /></ButtonLink>}
        </nav>
      )}
    </div>
  );
}
