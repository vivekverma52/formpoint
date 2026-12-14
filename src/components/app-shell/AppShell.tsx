"use client";
import { Bell, ChevronRight, Compass, Gift, LayoutDashboard, LogOut, Settings2, ShieldCheck, UserRound, Wallet } from "lucide-react";
import { LayoutGroup, motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { logoutAction } from "@/app/(auth)/actions";
import { Ring } from "@/components/shadcn/motion";
import { cn } from "@/lib/utils";

export interface ShellUser { name: string | null; email: string | null; isAdmin: boolean }

interface NavItem { href: string; label: string; icon: typeof Bell; match: (p: string) => boolean; badge?: string | null }

const initials = (u: ShellUser) =>
  ((u.name ?? u.email ?? "?").trim().split(/\s+/).slice(0, 2).map((w) => w.charAt(0)).join("") || "?").toUpperCase();

/**
 * Signed-in area frame: a sticky sidebar (profile card, navigation, completion nudge, sign out) on desktop,
 * a compact header with a scrollable pill row on mobile. The active item's highlight glides between items
 * (Framer Motion shared layout).
 */
export function AppShell({ user, percent, points, bonusEarned, children }: {
  user: ShellUser; percent: number | null; points: number | null; bonusEarned: boolean | null; children: ReactNode;
}) {
  const path = usePathname();
  const nav: NavItem[] = [
    { href: "/account", label: "Overview", icon: LayoutDashboard, match: (p) => p === "/account" },
    { href: "/profile", label: "My profile", icon: UserRound, match: (p) => p === "/profile" || p.startsWith("/profile/"), badge: percent !== null && percent < 100 ? `${percent}%` : null },
    { href: "/wallet", label: "Wallet", icon: Wallet, match: (p) => p.startsWith("/wallet"), badge: points !== null ? `${points.toLocaleString("en-IN")} pts` : null },
    { href: "/notifications", label: "Notifications", icon: Bell, match: (p) => p.startsWith("/notifications") },
    { href: "/account/notifications", label: "Alert settings", icon: Settings2, match: (p) => p.startsWith("/account/notifications") },
    ...(user.isAdmin ? [{ href: "/admin", label: "Admin console", icon: ShieldCheck, match: () => false }] : []),
  ];
  const first = user.name?.split(" ")[0];

  return (
    <div className="mx-auto grid w-full max-w-[1240px] gap-5 pt-5 pb-20 lg:grid-cols-[272px_minmax(0,1fr)] lg:gap-8 lg:pt-8">
      {/* ---------- Desktop sidebar ---------- */}
      <aside className="hidden lg:block">
        <div className="sticky top-[calc(var(--header-h)+16px)] grid gap-3">
          <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-4">
            <div className="glow pointer-events-none absolute inset-0 opacity-80" aria-hidden />
            <div className="relative flex items-center gap-3">
              <Avatar user={user} />
              <div className="min-w-0">
                <p className="truncate text-[15px] font-semibold text-foreground">{first ? `Hi, ${first}` : "Welcome back"}</p>
                <p className="truncate text-[13px] text-muted-foreground">{user.email}</p>
              </div>
            </div>
          </div>

          <nav aria-label="Your FormPoint" className="rounded-2xl border border-border bg-card p-2">
            <LayoutGroup id="side-nav">
              <ul className="m-0 grid list-none gap-0.5 p-0">
                {nav.map((n) => {
                  const active = n.match(path);
                  return (
                    <li key={n.href}>
                      <Link href={n.href} aria-current={active ? "page" : undefined}
                        className={cn("group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                          active ? "text-foreground" : "text-muted-foreground hover:text-foreground")}>
                        {active && (
                          <motion.span layoutId="side-nav-pill" className="absolute inset-0 rounded-xl bg-muted ring-1 ring-border"
                            transition={{ type: "spring", stiffness: 420, damping: 34 }} aria-hidden />
                        )}
                        {active && <motion.span layoutId="side-nav-bar" className="absolute top-2 bottom-2 left-0 w-[3px] rounded-full bg-brand" aria-hidden />}
                        <n.icon className={cn("relative size-[18px] transition-colors", active ? "text-primary" : "group-hover:text-foreground")} aria-hidden />
                        <span className="relative flex-1">{n.label}</span>
                        {n.badge && <span className="relative rounded-full bg-background px-2 py-0.5 text-[11px] font-semibold text-soft ring-1 ring-border tabular-nums">{n.badge}</span>}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </LayoutGroup>
          </nav>

          {percent !== null && percent < 100 ? (
            <Link href="/profile" className="group relative overflow-hidden rounded-2xl border border-border bg-card p-4 transition-colors hover:border-primary/40">
              <div className="flex items-center gap-3">
                <Ring value={percent} size={52} stroke={5} label="Profile completeness">
                  <span className="text-[13px] font-bold text-foreground tabular-nums">{percent}%</span>
                </Ring>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-foreground">Finish your profile</p>
                  <p className="text-[13px] leading-snug text-muted-foreground">
                    {bonusEarned === false ? <>Earn <b className="text-warning">100 points</b> when it&apos;s done</> : "So we can fill more forms for you"}
                  </p>
                </div>
                <ChevronRight className="ml-auto size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden />
              </div>
            </Link>
          ) : (
            <Link href="/directory" className="group flex items-center gap-3 rounded-2xl border border-border bg-card p-4 transition-colors hover:border-primary/40">
              <span className="grid size-10 place-items-center rounded-xl bg-brand text-white"><Compass className="size-5" aria-hidden /></span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-foreground">Explore colleges</span>
                <span className="block text-[13px] text-muted-foreground">Your profile is ready to apply</span>
              </span>
              <ChevronRight className="ml-auto size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden />
            </Link>
          )}

          <form action={logoutAction}>
            <button type="submit" className="flex w-full cursor-pointer items-center gap-3 rounded-xl border-0 bg-transparent px-4 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive">
              <LogOut className="size-[18px]" aria-hidden /> Sign out
            </button>
          </form>
        </div>
      </aside>

      {/* ---------- Mobile: profile strip + pill navigation ---------- */}
      <div className="grid gap-3 lg:hidden">
        <div className="flex items-center gap-3">
          <Avatar user={user} small />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[15px] font-semibold text-foreground">{first ? `Hi, ${first}` : "Welcome back"}</p>
            <p className="truncate text-[13px] text-muted-foreground">{user.email}</p>
          </div>
          {points !== null && (
            <Link href="/wallet" className="flex items-center gap-1.5 rounded-full bg-warning/12 px-3 py-1.5 text-[13px] font-semibold text-warning">
              <Gift className="size-3.5" aria-hidden /> {points.toLocaleString("en-IN")}
            </Link>
          )}
        </div>
        <nav aria-label="Your FormPoint" className="no-scrollbar -mx-4 overflow-x-auto px-4">
          <LayoutGroup id="top-nav">
            <ul className="m-0 flex w-max list-none gap-1 rounded-full border border-border bg-card p-1">
              {nav.map((n) => {
                const active = n.match(path);
                return (
                  <li key={n.href}>
                    <Link href={n.href} aria-current={active ? "page" : undefined}
                      className={cn("relative flex items-center gap-2 rounded-full px-3.5 py-2 text-[13px] font-semibold whitespace-nowrap transition-colors",
                        active ? "text-background" : "text-muted-foreground")}>
                      {active && <motion.span layoutId="top-nav-pill" className="absolute inset-0 rounded-full bg-foreground" transition={{ type: "spring", stiffness: 420, damping: 34 }} aria-hidden />}
                      <n.icon className="relative size-4" aria-hidden />
                      <span className="relative">{n.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </LayoutGroup>
        </nav>
      </div>

      <div className="min-w-0">{children}</div>
    </div>
  );
}

function Avatar({ user, small }: { user: ShellUser; small?: boolean }) {
  return (
    <span className={cn("relative grid shrink-0 place-items-center rounded-full bg-brand p-[2px]", small ? "size-10" : "size-12")} aria-hidden>
      <span className={cn("grid size-full place-items-center rounded-full bg-card font-bold text-foreground", small ? "text-sm" : "text-base")}>{initials(user)}</span>
    </span>
  );
}
