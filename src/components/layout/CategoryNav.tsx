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
<<<<<<< HEAD
 * Header row of four buttons (Forms, Counselling, College, Course). Clicking one opens a panel.
 * Forms, Counselling, Course: the categories on the left, the chosen category's items on the right.
 * College: just the streams in one row; each opens the home "All streams" table filtered to that stream.
=======
 * Header row of four buttons (Forms, Counselling, College, Course). Clicking one opens a panel:
 * the categories on the left, and the chosen category's items for that button on the right.
 * `categories` comes from the server (CMS-backed, sample as fallback — see getNavCategories):
 * a client component can't call server-only data functions itself.
>>>>>>> 3029c3b7f3a9d37ea824f5ae11a014ce0ab35d0b
 */
export function CategoryNav({ categories, children }: { categories: Category[]; children?: ReactNode }) {
  const [tab, setTab] = useState<SectionKey | null>(null);
  const [catSlug, setCatSlug] = useState(categories[0]?.slug ?? "");
  const [edges, setEdges] = useState({ start: false, end: false });
  const root = useRef<HTMLDivElement>(null);
  const row = useRef<HTMLElement>(null);
  const pathname = usePathname();

  useEffect(() => setTab(null), [pathname]);
  // Which stream the home "All streams" table is showing (from ?stream=), to highlight its tile in the College menu.
  const [curStream, setCurStream] = useState<string | null>(null);
  useEffect(() => {
    if (tab === "colleges") setCurStream(pathname === "/" ? new URLSearchParams(window.location.search).get("stream") : null);
  }, [tab, pathname]);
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

      <div id="category-panel" className={s.panel} data-kind={sec?.key} hidden={!sec}>
        {sec && cat && (sec.key === "colleges" ? (
          /* College: a black strip of white tiles (icon + one word). Each opens the home "All streams" table with its
             Stream filter set (categories without a college stream open their category page's colleges). */
          <div className={cx(s.inner, s.innerRow)}>
            <nav aria-label="Colleges by stream">
              <ul className={s.tiles}>
                <li>
                  <Link href={streamHref()} className={s.tile} style={{ "--ic": "#52525b" } as CSSProperties} onClick={() => setTab(null)}>
                    <span className={s.tileIcon}><Icon name="grid" size={18} /></span>
                    <span className={s.tileLabel}>All streams</span>
                  </Link>
                </li>
                {CATEGORIES.map((c) => {
                  const [icon, color] = TILE_ICON[c.slug] ?? (["cap", "#2563eb"] as const);
                  const on = !!c.stream && c.stream === curStream;
                  return (
                    <li key={c.slug}>
                      <Link
                        href={c.stream ? streamHref(c.stream) : `/category/${c.slug}#${sec.id}`}
                        className={s.tile}
                        style={{ "--ic": color } as CSSProperties}
                        title={c.label}
                        aria-current={on ? "true" : undefined}
                        onClick={() => setTab(null)}
                      >
                        <span className={s.tileIcon}><Icon name={icon} size={18} /></span>
                        <span className={s.tileLabel}>{c.short}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </nav>
          </div>
        ) : (
          /* Forms, Counselling, Course: categories on the left, the chosen category's items on the right. */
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
                    <span title={c.label}>{c.short}</span>
                    <Icon name="chevronRight" size={14} />
                  </button>
                </li>
              ))}
            </ul>
            <section className={s.items} aria-labelledby="category-panel-title">
              <PanelHead cat={cat} sec={sec} />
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
        ))}
        {/* College: dim the page under the strip, so the strip clearly sits over it (instead of looking like it
            cuts the content in half). Clicking the dimmed area closes the menu. */}
        {sec?.key === "colleges" && <div className={s.scrim} aria-hidden onClick={() => setTab(null)} />}
      </div>
    </div>
  );
}

/** College menu tiles: an icon and its colour per category (the icon sits in a soft box of that colour). */
const TILE_ICON: Record<string, readonly [IconName, string]> = {
  "engineering-technology": ["engineering", "#2563eb"],
  "management-mba": ["management", "#047857"],
  "medicine-healthcare": ["medical", "#e11d48"],
  law: ["law", "#475569"],
  "government-jobs-civil-services": ["landmark", "#4f46e5"],
  "banking-insurance": ["banknote", "#0f766e"],
  "teaching-education": ["presentation", "#dc2626"],
  "commerce-finance-accounting": ["commerce", "#7c3aed"],
  "school-university-entrance": ["pencil", "#a21caf"],
  "railways-psu": ["train", "#b45309"],
  "defence-police": ["shield", "#15803d"],
};

/** The home page "All streams" table (Top universities), optionally filtered to one stream; lands on the table itself. */
const streamHref = (stream?: string) => (stream ? `/?stream=${encodeURIComponent(stream)}#all-streams` : "/#all-streams");

type Cat = (typeof CATEGORIES)[number];
type Sec = (typeof CATEGORY_SECTIONS)[number];

/** Panel heading: section name, the chosen category, and "View all". */
function PanelHead({ cat, sec }: { cat: Cat; sec: Sec }) {
  return (
    <div className={s.head}>
      <div>
        <span className={s.eyebrow}>{sec.title}</span>
        <b id="category-panel-title" title={cat.label}>{cat.short}</b>
      </div>
      <Link href={`/category/${cat.slug}#${sec.id}`} className={s.all}>View all <Icon name="arrowRight" size={14} /></Link>
    </div>
  );
}
