"use client";
import { BookOpenCheck, FileText, GraduationCap, MapPin, Settings, UsersRound } from "lucide-react";
import { LayoutGroup, motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const TABS = [
  { href: "/profile/personal", label: "Student & parents", icon: UsersRound },
  { href: "/profile/address", label: "Address", icon: MapPin },
  { href: "/profile/education", label: "Education", icon: GraduationCap },
  { href: "/profile/scores", label: "Entrance scores", icon: BookOpenCheck },
  { href: "/profile/documents", label: "Documents", icon: FileText },
  { href: "/profile/account", label: "Account", icon: Settings },
];

/** Section tabs; the active highlight slides between tabs. Sticks under the site header while scrolling. */
export function ProfileTabs() {
  const path = usePathname();
  return (
    <nav aria-label="Profile sections" className="no-scrollbar sticky top-[calc(var(--header-h)+8px)] z-10 -mx-1 overflow-x-auto px-1">
      <LayoutGroup id="profile-tabs">
        <ul className="m-0 flex w-max min-w-full list-none gap-1 rounded-2xl border border-border bg-card/85 p-1.5 shadow-sm backdrop-blur-md">
          {TABS.map((t) => {
            const active = path === t.href;
            return (
              <li key={t.href} className="flex-auto">
                <Link href={t.href} aria-current={active ? "page" : undefined}
                  className={cn("relative flex items-center justify-center gap-2 rounded-xl px-3.5 py-2 text-[13.5px] font-semibold whitespace-nowrap transition-colors",
                    active ? "text-primary-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground")}>
                  {active && <motion.span layoutId="profile-tab" className="absolute inset-0 rounded-xl bg-primary shadow-md shadow-primary/25" transition={{ type: "spring", stiffness: 420, damping: 34 }} aria-hidden />}
                  <t.icon className="relative size-4 shrink-0" aria-hidden />
                  <span className="relative">{t.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </LayoutGroup>
    </nav>
  );
}
