"use client";
import { useEffect, useState, type ReactNode } from "react";
import { Icon, type IconName } from "@/components/ui/Icon";
import s from "./account.module.css";

export interface NavItem { id: string; label: string; icon: IconName; danger?: boolean }

/** Sticky section menu: highlights the section in view (scroll-spy). Sidebar on desktop, chip row on mobile. */
export function AccountNav({ items, footer }: { items: NavItem[]; footer?: ReactNode }) {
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
    <nav className={s.nav} aria-label="Account sections">
      <ul>
        {items.map((i) => (
          <li key={i.id}>
            <a href={`#${i.id}`} aria-current={active === i.id ? "true" : undefined} data-danger={i.danger || undefined}
              onClick={() => setActive(i.id)}>
              <Icon name={i.icon} size={17} /><span>{i.label}</span>
            </a>
          </li>
        ))}
      </ul>
      {footer && <div className={s.navFoot}>{footer}</div>}
    </nav>
  );
}
