"use client";
import {
  BadgePercent, Building2, ExternalLink, GraduationCap, Images, Inbox, LayoutDashboard, LogOut, Menu, Settings2, Sparkles, Ticket, Users, X,
  type LucideIcon,
} from "lucide-react";
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { logoutAction } from "@/app/(auth)/actions";
import { cn } from "@/lib/utils";

/** Icon names a server layout can pass (components themselves can't cross the server/client boundary). */
const ICONS = {
  dashboard: LayoutDashboard, profile: Building2, media: Images, facilities: Sparkles, courses: GraduationCap,
  offers: BadgePercent, coupons: Ticket, applicants: Users, leads: Inbox, manage: Settings2, external: ExternalLink,
} satisfies Record<string, LucideIcon>;
export type ConsoleIcon = keyof typeof ICONS;

export interface ConsoleNavItem {
  href: string; label: string; icon: ConsoleIcon;
  /** Only this exact path is active (e.g. a dashboard at the section root). */
  exact?: boolean;
  /** Another path prefix that also highlights this item (e.g. a list's detail pages living elsewhere). */
  alsoActive?: string;
}
export interface ConsoleNavGroup { label?: string; items: ConsoleNavItem[] }
export interface ConsoleWorkspace {
  /** Console name, e.g. "College portal". */
  kind: string;
  /** Who the console is for, e.g. the college's name. */
  name: string;
  detail?: string | null;
  status?: { label: string; tone: "success" | "warning" | "neutral" } | null;
}
export interface ConsoleUser { name: string | null; email: string | null }

const initialsOf = (text: string) =>
  (text.trim().split(/\s+/).filter((w) => !/^(of|and|the|for|&)$/i.test(w)).slice(0, 2).map((w) => w.charAt(0)).join("") || "?").toUpperCase();

/**
 * Full-page frame for the partner consoles (college portal, college dashboard, consultant): a sticky sidebar with
 * the workspace card, grouped navigation (the active item's highlight glides between items), quick links and the
 * signed-in user; on phones, a top strip with a slide-down menu. The public site header and footer are hidden on
 * these routes (lib/console-paths.ts, applied by components/layout/PublicOnly.tsx), so this is the whole page.
 */
export function ConsoleShell({ workspace, groups, links = [], user, children }: {
  workspace: ConsoleWorkspace; groups: ConsoleNavGroup[]; links?: ConsoleNavItem[]; user: ConsoleUser; children: ReactNode;
}) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]);
  const under = (p: string) => path === p || path.startsWith(`${p}/`);
  const isActive = (n: ConsoleNavItem) => (n.exact ? path === n.href : under(n.href)) || Boolean(n.alsoActive && under(n.alsoActive));
  const all = groups.flatMap((g) => g.items);
  const current = all.find(isActive);

  return (
    <div data-console-shell className="min-h-dvh bg-background lg:grid lg:grid-cols-[272px_minmax(0,1fr)]">
      {/* ---------- Desktop sidebar ---------- */}
      <aside className="sticky top-0 hidden h-dvh flex-col gap-4 overflow-y-auto border-r border-border bg-card/60 px-4 py-5 backdrop-blur lg:flex">
        <Brand kind={workspace.kind} />
        <WorkspaceCard workspace={workspace} />
        <Nav groups={groups} isActive={isActive} layoutId="console-side" />
        <div className="mt-auto grid min-w-0 grid-cols-[minmax(0,1fr)] gap-1">
          {links.map((l) => <QuickLink key={l.href} item={l} />)}
          <UserRow user={user} />
        </div>
      </aside>

      {/* ---------- Phones and tablets: top strip + slide-down menu ---------- */}
      <header className="sticky top-0 z-30 border-b border-border bg-card/85 backdrop-blur lg:hidden">
        <div className="flex items-center gap-3 px-4 py-3">
          <Monogram text={workspace.name} small />
          <div className="min-w-0 flex-1">
            <p className="m-0 truncate text-[15px] font-semibold text-foreground">{workspace.name}</p>
            <p className="m-0 truncate text-xs text-muted-foreground">{current ? `${workspace.kind} · ${current.label}` : workspace.kind}</p>
          </div>
          <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-controls="console-menu"
            className="grid size-10 cursor-pointer place-items-center rounded-xl border border-border bg-card text-foreground">
            {open ? <X className="size-5" aria-hidden /> : <Menu className="size-5" aria-hidden />}
            <span className="sr-only">{open ? "Close menu" : "Open menu"}</span>
          </button>
        </div>
        <AnimatePresence initial={false}>
          {open && (
            <motion.div id="console-menu" className="overflow-hidden border-t border-border"
              initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}>
              <div className="grid gap-3 px-4 py-4">
                <Nav groups={groups} isActive={isActive} layoutId="console-top" />
                <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-1 border-t border-border pt-3">
                  {links.map((l) => <QuickLink key={l.href} item={l} />)}
                  <UserRow user={user} />
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <main className="min-w-0">
        <div className="mx-auto w-full max-w-[1160px] px-4 pt-6 pb-20 sm:px-6 lg:px-10 lg:pt-9">{children}</div>
      </main>
    </div>
  );
}

function Brand({ kind }: { kind: string }) {
  return (
    <div className="flex items-center justify-between gap-2 px-1">
      <Link href="/" className="flex items-center gap-2.5 text-foreground" aria-label="FormPoint home">
        <svg viewBox="0 0 32 32" width="26" height="26" aria-hidden className="fill-current">
          <path fillRule="evenodd" d="M6.5 3H17a8.5 8.5 0 0 1 0 17h-6v7a2 2 0 0 1-2 2H6.5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm4.5 6v5.5h5.5a2.75 2.75 0 0 0 0-5.5Z" />
          <rect x="9" y="9.75" width="7" height="4" rx="2" className="fill-primary" />
          <circle cx="24.5" cy="26" r="3.5" className="fill-primary" />
        </svg>
        <span className="text-[19px] leading-none font-semibold tracking-[-0.02em]">FormPoint<i className="ml-px inline-block size-[0.2em] rounded-full bg-primary" aria-hidden /></span>
      </Link>
      <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-semibold tracking-wide text-primary">{kind}</span>
    </div>
  );
}

function Monogram({ text, small }: { text: string; small?: boolean }) {
  return (
    <span className={cn("grid shrink-0 place-items-center rounded-xl bg-brand p-[2px]", small ? "size-10" : "size-11")} aria-hidden>
      <span className="grid size-full place-items-center rounded-[10px] bg-card text-sm font-bold text-foreground">{initialsOf(text)}</span>
    </span>
  );
}

const STATUS_TONE = { success: "bg-success/12 text-success", warning: "bg-warning/14 text-warning", neutral: "bg-muted text-soft" };

function WorkspaceCard({ workspace }: { workspace: ConsoleWorkspace }) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-3.5">
      <div className="glow pointer-events-none absolute inset-0 opacity-80" aria-hidden />
      <div className="relative flex items-center gap-3">
        <Monogram text={workspace.name} />
        <div className="min-w-0">
          <p className="m-0 truncate text-[15px] leading-snug font-semibold text-foreground" title={workspace.name}>{workspace.name}</p>
          {workspace.detail && <p className="m-0 truncate text-xs text-muted-foreground">{workspace.detail}</p>}
          {workspace.status && (
            <span className={cn("mt-1 inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-semibold", STATUS_TONE[workspace.status.tone])}>
              <span className="size-1.5 rounded-full bg-current" aria-hidden />{workspace.status.label}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

function Nav({ groups, isActive, layoutId }: { groups: ConsoleNavGroup[]; isActive: (n: ConsoleNavItem) => boolean; layoutId: string }) {
  const reduce = useReducedMotion();
  return (
    <nav aria-label="Console">
      <LayoutGroup id={layoutId}>
        <div className="grid gap-4">
          {groups.map((g, gi) => (
            <div key={g.label ?? gi} className="grid gap-0.5">
              {g.label && <p className="m-0 mb-1 px-3 text-[11px] font-semibold tracking-[0.12em] text-faint uppercase">{g.label}</p>}
              <ul className="m-0 grid list-none gap-0.5 p-0">
                {g.items.map((n) => {
                  const active = isActive(n);
                  const Icon = ICONS[n.icon];
                  return (
                    <li key={n.href}>
                      <Link href={n.href} aria-current={active ? "page" : undefined}
                        className={cn("group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                          active ? "text-foreground" : "text-muted-foreground hover:bg-muted/60 hover:text-foreground")}>
                        {active && (
                          <motion.span layoutId={`${layoutId}-pill`} className="absolute inset-0 rounded-xl bg-muted ring-1 ring-border"
                            transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 34 }} aria-hidden />
                        )}
                        {active && <motion.span layoutId={`${layoutId}-bar`} className="absolute top-2 bottom-2 left-0 w-[3px] rounded-full bg-brand" aria-hidden />}
                        <Icon className={cn("relative size-[18px] shrink-0 transition-colors", active ? "text-primary" : "group-hover:text-foreground")} aria-hidden />
                        <span className="relative truncate">{n.label}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </LayoutGroup>
    </nav>
  );
}

function QuickLink({ item }: { item: ConsoleNavItem }) {
  const Icon = ICONS[item.icon];
  return (
    <Link href={item.href} className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground">
      <Icon className="size-[18px]" aria-hidden />
      <span className="flex-1">{item.label}</span>
    </Link>
  );
}

function UserRow({ user }: { user: ConsoleUser }) {
  const label = user.name ?? user.email ?? "Signed in";
  return (
    <div className="mt-1 flex min-w-0 items-center gap-3 rounded-xl border border-border bg-card px-3 py-2.5">
      <span className="grid size-8 shrink-0 place-items-center rounded-full bg-muted text-xs font-bold text-foreground" aria-hidden>{initialsOf(label)}</span>
      <div className="min-w-0 flex-1">
        <p className="m-0 truncate text-[13px] font-semibold text-foreground">{user.name ?? "Your account"}</p>
        {user.email && <p className="m-0 truncate text-xs text-muted-foreground">{user.email}</p>}
      </div>
      <form action={logoutAction}>
        <button type="submit" title="Sign out"
          className="grid size-8 cursor-pointer place-items-center rounded-lg border-0 bg-transparent text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive">
          <LogOut className="size-4" aria-hidden /><span className="sr-only">Sign out</span>
        </button>
      </form>
    </div>
  );
}
