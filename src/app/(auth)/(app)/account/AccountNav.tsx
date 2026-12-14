"use client";
import { Database, KeyRound, Mail, MonitorSmartphone, UserRound, type LucideIcon } from "lucide-react";
import { LayoutGroup, motion } from "motion/react";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

const ICONS: Record<string, LucideIcon> = { profile: UserRound, email: Mail, password: KeyRound, devices: MonitorSmartphone, data: Database };

export interface NavItem { id: string; label: string }

/** Sticky pill menu of the page's sections: highlights the one in view (scroll-spy); the highlight slides. */
export function AccountNav({ items }: { items: NavItem[] }) {
  const [active, setActive] = useState(items[0]?.id ?? "");
  useEffect(() => {
    const els = items.map((i) => document.getElementById(i.id)).filter((e): e is HTMLElement => Boolean(e));
    const io = new IntersectionObserver(
      (entries) => {
        const hit = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (hit) setActive(hit.target.id);
      },
      // A section counts as "current" while it crosses the upper third of the screen.
      { rootMargin: "-20% 0px -65% 0px" },
    );
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, [items]);

  return (
    <nav aria-label="Account sections" className="no-scrollbar sticky top-[calc(var(--header-h)+8px)] z-10 -mx-1 overflow-x-auto px-1">
      <LayoutGroup id="account-nav">
        <ul className="m-0 flex w-max min-w-full list-none gap-1 rounded-2xl border border-border bg-card/85 p-1.5 shadow-sm backdrop-blur-md">
          {items.map((i) => {
            const Icon = ICONS[i.id] ?? UserRound;
            const on = active === i.id;
            return (
              <li key={i.id} className="flex-1">
                <a href={`#${i.id}`} aria-current={on ? "true" : undefined} onClick={() => setActive(i.id)}
                  className={cn("relative flex items-center justify-center gap-2 rounded-xl px-3.5 py-2 text-[13.5px] font-semibold whitespace-nowrap transition-colors",
                    on ? "text-primary-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground")}>
                  {on && <motion.span layoutId="account-nav-pill" className="absolute inset-0 rounded-xl bg-primary shadow-md shadow-primary/25" transition={{ type: "spring", stiffness: 420, damping: 34 }} aria-hidden />}
                  <Icon className="relative size-4" aria-hidden />
                  <span className="relative">{i.label}</span>
                </a>
              </li>
            );
          })}
        </ul>
      </LayoutGroup>
    </nav>
  );
}
