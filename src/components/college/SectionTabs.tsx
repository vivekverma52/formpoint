"use client";
import { useEffect, useRef, useState } from "react";
import s from "./CollegeCover.module.css";

/**
 * Floating pill tabs for the college page. Sticks under the site header; the tab for the section in view is
 * highlighted (and scrolled into view on narrow screens). Plain anchor links, so it works without JavaScript.
 */
export function SectionTabs({ tabs }: { tabs: readonly (readonly [id: string, label: string])[] }) {
  const [active, setActive] = useState(tabs[0]?.[0] ?? "");
  const row = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const els = tabs.map(([id]) => document.getElementById(id)).filter((e): e is HTMLElement => Boolean(e));
    // A section counts as "in view" once its top passes a line a little below the sticky header and tabs.
    const io = new IntersectionObserver((entries) => {
      const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
      if (visible[0]) setActive(visible[0].target.id);
    }, { rootMargin: "-190px 0px -55% 0px" });
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, [tabs]);

  useEffect(() => {
    row.current?.querySelector<HTMLElement>(`[data-id="${active}"]`)?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [active]);

  return (
    <nav className={s.tabs} aria-label="On this page">
      <div ref={row} className={s.tabRow}>
        {tabs.map(([id, label]) => (
          <a key={id} href={`#${id}`} data-id={id} aria-current={active === id ? "location" : undefined} onClick={() => setActive(id)}>{label}</a>
        ))}
      </div>
    </nav>
  );
}
