"use client";
import { LayoutGroup, motion } from "motion/react";
import Link from "next/link";
import { cn } from "@/lib/utils";

/** Segmented All / Unread switch; the highlight slides between the two. */
export function FilterTabs({ tabs }: { tabs: { href: string; label: string; active: boolean }[] }) {
  return (
    <nav aria-label="Filter notifications">
      <LayoutGroup id="inbox-filter">
        <ul className="m-0 flex list-none gap-1 rounded-xl border border-border bg-card p-1">
          {tabs.map((t) => (
            <li key={t.label}>
              <Link href={t.href} aria-current={t.active ? "page" : undefined}
                className={cn("relative block rounded-lg px-4 py-1.5 text-[13.5px] font-semibold transition-colors", t.active ? "text-background" : "text-muted-foreground hover:text-foreground")}>
                {t.active && <motion.span layoutId="inbox-filter-pill" className="absolute inset-0 rounded-lg bg-foreground" transition={{ type: "spring", stiffness: 420, damping: 34 }} aria-hidden />}
                <span className="relative">{t.label}</span>
              </Link>
            </li>
          ))}
        </ul>
      </LayoutGroup>
    </nav>
  );
}
