"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Icon, type IconName } from "@/components/ui";
import { CATEGORY_SECTIONS, itemHref, type Category } from "@/lib/data/categories";
import { cx } from "@/lib/cx";
import s from "./CategoryNav.module.css";

type SectionKey = (typeof CATEGORY_SECTIONS)[number]["key"];

/** The four header buttons, in display order. */
const TABS: { key: SectionKey; label: string; icon: IconName; color: string }[] = [
  { key: "forms", label: "Forms", icon: "form", color: "var(--blue)" },
  { key: "counselling", label: "Counselling", icon: "chat", color: "var(--green)" },
  { key: "colleges", label: "College", icon: "cap", color: "#f97316" },
  { key: "courses", label: "Course", icon: "commerce", color: "#8b5cf6" },
];

/**
 * Header row of four buttons (Forms, Counselling, College, Course). Clicking one opens a panel:
 * the categories on the left, and the chosen category's items for that button on the right.
 * `categories` comes from the server (CMS-backed, sample as fallback — see getNavCategories):
 * a client component can't call server-only data functions itself.
 */
export function CategoryNav({ categories, children }: { categories: Category[]; children?: ReactNode }) {
  const [tab, setTab] = useState<SectionKey | null>(null);
  const [catSlug, setCatSlug] = useState(categories[0]?.slug ?? "");
  const [edges, setEdges] = useState({ start: false, end: false });
  const root = useRef<HTMLDivElement>(null);
  const row = useRef<HTMLElement>(null);
  const pathname = usePathname();

  useEffect(() => setTab(null), [pathname]);
  useEffect(() => {
    if (!tab) return;
    const onDoc = (e: MouseEvent) => { if (!root.current?.contains(e.target as Node)) setTab(null); };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      root.current?.querySelector<HTMLButtonElement>(`[data-tab="${tab}"]`)?.focus();
      setTab(null);
    };
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDoc); document.removeEventListener("keydown", onKey); };
  }, [tab]);

  // Track which sides of the row have more to scroll to (drives the arrows and edge fades on narrow screens).
  useEffect(() => {
    const el = row.current;
    if (!el) return;
    const update = () => setEdges({ start: el.scrollLeft > 4, end: el.scrollLeft + el.clientWidth < el.scrollWidth - 4 });
    update();
    el.addEventListener("scroll", update, { passive: true });
    // ResizeObserver is missing in very old browsers; there the arrows just follow scrolling and window resizes.
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(update) : null;
    if (!ro) window.addEventListener("resize", update);
    ro?.observe(el);
    return () => { el.removeEventListener("scroll", update); ro?.disconnect(); window.removeEventListener("resize", update); };
  }, []);
  // Both arrow slots stay reserved while the row overflows, so the row doesn't jump as one hides.
  const overflow = edges.start || edges.end;
  const scroll = (dir: 1 | -1) => row.current?.scrollBy({ left: dir * row.current.clientWidth * 0.6, behavior: "smooth" });

  const sec = CATEGORY_SECTIONS.find((x) => x.key === tab);
  const cat = categories.find((c) => c.slug === catSlug) ?? categories[0];

  return (
    <div ref={root} className={s.root}>
      <div className={s.band}>
        <div className={cx(s.bar, edges.start && s.fadeStart, edges.end && s.fadeEnd)}>
          {overflow && <button type="button" className={s.arrow} disabled={!edges.start} aria-label="Scroll menu left" onClick={() => scroll(-1)}><Icon name="chevronLeft" size={18} /></button>}
          <nav ref={row} className={s.row} aria-label="Browse">
            {TABS.map((t) => (
              <button
                key={t.key}
                type="button"
                data-tab={t.key}
                className={cx(s.tab, t.key === tab && s.on)}
                aria-expanded={t.key === tab}
                aria-controls="category-panel"
                onClick={() => setTab((cur) => (cur === t.key ? null : t.key))}
              >
                <Icon name={t.icon} size={16} style={{ "--ic": t.color } as CSSProperties} />
                {t.label}
                <Icon name="chevronDown" size={12} />
              </button>
            ))}
            {children && <><span className={s.sep} aria-hidden />{children}</>}
          </nav>
          {overflow && <button type="button" className={s.arrow} disabled={!edges.end} aria-label="Scroll menu right" onClick={() => scroll(1)}><Icon name="chevronRight" size={18} /></button>}
        </div>
      </div>

      <div id="category-panel" className={s.panel} hidden={!sec}>
        {sec && cat && (
          <div className={s.inner}>
            <ul className={s.cats} aria-label="Categories">
              {categories.map((c) => (
                <li key={c.slug}>
                  <button
                    type="button"
                    className={cx(s.cat, c.slug === cat.slug && s.catOn)}
                    aria-pressed={c.slug === cat.slug}
                    onClick={() => setCatSlug(c.slug)}
                    onPointerEnter={(e) => e.pointerType === "mouse" && setCatSlug(c.slug)}
                  >
                    {c.label}
                    <Icon name="chevronRight" size={14} />
                  </button>
                </li>
              ))}
            </ul>
            <section className={s.items} aria-labelledby="category-panel-title">
              <div className={s.head}>
                <div>
                  <span className={s.eyebrow}>{sec.title}</span>
                  <b id="category-panel-title">{cat.label}</b>
                </div>
                <Link href={`/category/${cat.slug}#${sec.id}`} className={s.all}>View all <Icon name="arrowRight" size={14} /></Link>
              </div>
              <ul className={s.list}>
                {cat[sec.key].map((it) => (
                  <li key={it.label}>
                    <Link href={itemHref(cat, sec, it)} className={s.item}>
                      <span>{it.label}</span>
                      {it.note && <small>{it.note}</small>}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
