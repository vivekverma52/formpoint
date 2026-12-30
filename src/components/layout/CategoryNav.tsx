"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from "motion/react";
import { Fragment, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Icon, type IconName } from "@/components/ui";
import { FormStatus } from "@/components/forms/FormStatus";
import { CATEGORY_SECTIONS, formatFormDate, isExternal, itemHref, type Category } from "@/lib/data/categories";
import { getFormDetail } from "@/lib/data/formDetails";
import { cx } from "@/lib/cx";
import s from "./CategoryNav.module.css";

type SectionKey = (typeof CATEGORY_SECTIONS)[number]["key"];
/** "jobs" is the Forms panel narrowed to the job categories (government, banking, teaching, railways, defence). */
type TabKey = SectionKey | "jobs";

/** The header buttons, in display order. */
const TABS: { key: TabKey; label: string; icon: IconName; color: string }[] = [
  { key: "forms", label: "Forms", icon: "form", color: "var(--blue)" },
  { key: "counselling", label: "Counselling", icon: "chat", color: "var(--green)" },
  { key: "colleges", label: "College", icon: "cap", color: "#f97316" },
  { key: "courses", label: "Course", icon: "commerce", color: "#8b5cf6" },
  { key: "jobs", label: "Jobs", icon: "briefcase", color: "#b45309" },
];

/** Categories that are recruitment (jobs) rather than admissions. CMS categories without these slugs match by name. */
const JOB_SLUGS = new Set(["government-jobs-civil-services", "banking-insurance", "teaching-education", "railways-psu", "defence-police"]);
const isJobCategory = (c: Category) => JOB_SLUGS.has(c.slug) || /\b(jobs?|recruitment|banking|railways?|defen[cs]e|police|teaching)\b/i.test(c.label);

/**
 * Header row of four buttons (Forms, Counselling, College, Course). Clicking one opens a panel.
 * Forms, Counselling, Course: the categories on the left, the chosen category's items on the right.
 * College: just the streams in one row; each opens the home "All streams" table filtered to that stream.
 * `categories` comes from the server (CMS-backed, sample as fallback — see getNavCategories):
 * a client component can't call server-only data functions itself.
 */
export function CategoryNav({ categories, children }: { categories: Category[]; children?: ReactNode }) {
  const [tab, setTab] = useState<TabKey | null>(null);
  const [catSlug, setCatSlug] = useState(categories[0]?.slug ?? "");
  const [edges, setEdges] = useState({ start: false, end: false });
  const root = useRef<HTMLDivElement>(null);
  const row = useRef<HTMLElement>(null);
  const pathname = usePathname();
  const reduce = useReducedMotion();
  /** The exam whose fact sheet is open in the Forms panel, as "category-slug:label". */
  const [openForm, setOpenForm] = useState<string | null>(null);
  /** Forms search: while it has text, the table lists matching forms from every category. */
  const [q, setQ] = useState("");
  useEffect(() => { if (!tab) setQ(""); }, [tab]);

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

  const jobs = tab === "jobs";
  const jobCats = categories.filter(isJobCategory);
  const tabs = jobCats.length ? TABS : TABS.filter((t) => t.key !== "jobs");
  const sec = CATEGORY_SECTIONS.find((x) => x.key === (jobs ? "forms" : tab));
  /** The categories the open panel lists: all of them, or only the job ones under Jobs. */
  const list = jobs ? jobCats : categories;
  const cat = list.find((c) => c.slug === catSlug) ?? list[0];
  const needle = q.trim().toLowerCase();
  const formRows = !cat ? [] : needle
    ? list.flatMap((c) => c.forms.filter((it) => `${it.label} ${it.note ?? ""}`.toLowerCase().includes(needle)).map((it) => ({ c, it })))
    : cat.forms.map((it) => ({ c: cat, it }));

  return (
    <div ref={root} className={s.root}>
      <div className={s.band}>
        <div className={cx(s.bar, edges.start && s.fadeStart, edges.end && s.fadeEnd)}>
          {overflow && <button type="button" className={s.arrow} disabled={!edges.start} aria-label="Scroll menu left" onClick={() => scroll(-1)}><Icon name="chevronLeft" size={18} /></button>}
          <nav ref={row} className={s.row} aria-label="Browse">
            {tabs.map((t) => (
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

      <div id="category-panel" className={s.panel} data-kind={sec?.key} hidden={!sec || !cat}>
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
                {categories.map((c) => {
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
          /* Forms, Counselling, Course: colour-coded categories on the left (the highlight glides between them),
             the chosen category's items on the right as cards that fade in one after another.
             `categories` is CMS-backed (sample fallback), not the static CATEGORIES list. */
          <div className={cx(s.inner, s.innerList)}>
            <LayoutGroup id="category-rail">
              <ul className={s.cats} aria-label={jobs ? "Job categories" : "Categories"}>
                {list.map((c) => {
                  const [icon, color] = TILE_ICON[c.slug] ?? (["cap", "#2563eb"] as const);
                  const on = c.slug === cat.slug;
                  return (
                    <li key={c.slug}>
                      <button
                        type="button"
                        className={cx(s.cat, on && s.catOn)}
                        style={{ "--ic": color } as CSSProperties}
                        aria-pressed={on}
                        // Click only: switching on hover changed the list when the pointer merely crossed a category.
                        onClick={() => setCatSlug(c.slug)}
                      >
                        {on && <motion.span layoutId="category-pill" className={s.catPill} transition={{ type: "spring", stiffness: 500, damping: 38 }} aria-hidden />}
                        <span className={s.catIcon}><Icon name={icon} size={16} /></span>
                        <span className={s.catLabel} title={c.label}>{c.short}</span>
                        <span className={s.catCount}>{c[sec.key].length}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </LayoutGroup>
            <section className={s.items} aria-labelledby="category-panel-title" style={{ "--ic": (TILE_ICON[cat.slug] ?? ["cap", "#2563eb"])[1] } as CSSProperties}>
              <AnimatePresence mode="wait" initial={false}>
                <motion.div key={`${tab}-${cat.slug}`} initial={reduce ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={reduce ? undefined : { opacity: 0, y: -6 }} transition={{ duration: 0.18 }}>
                  <PanelHead cat={cat} sec={sec} eyebrow={jobs ? "Recruitment forms" : undefined} search={sec.key === "forms" && (
                    <label className={s.search}>
                      <Icon name="search" size={16} />
                      <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={jobs ? "Search jobs, e.g. SSC, IBPS, RRB" : "Search forms, e.g. JEE, NEET"}
                        aria-label={jobs ? "Search job recruitment forms" : "Search application forms"} aria-controls="category-forms" />
                    </label>
                  )} />
                  {sec.key === "forms" ? (
                    <table id="category-forms" className={s.formTable}>
                      <thead>
                        <tr><th scope="col">Exam form</th><th scope="col">Opening date</th><th scope="col">Closing date</th><th scope="col"><span className="sr-only">Link</span></th></tr>
                      </thead>
                      <motion.tbody initial={reduce ? false : "hidden"} animate="show"
                        variants={{ hidden: {}, show: { transition: { staggerChildren: 0.035, delayChildren: 0.05 } } }}>
                        {formRows.map(({ c, it }) => {
                          const href = itemHref(c, sec, it);
                          const opens = formatFormDate(it.opens);
                          const closes = formatFormDate(it.closes);
                          const detail = getFormDetail(it.label);
                          const formKey = `${c.slug}:${it.label}`;
                          const isOpen = openForm === formKey;
                          const detailId = `form-detail-${c.slug}-${it.label.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}`;
                          return (
                            <Fragment key={formKey}>
                            <motion.tr className={isOpen ? s.rowOpen : undefined} variants={{ hidden: { opacity: 0, y: 6 }, show: { opacity: 1, y: 0, transition: { duration: 0.2 } } }}>
                              <th scope="row">
                                <button type="button" className={s.formName} aria-expanded={isOpen} aria-controls={detail ? detailId : undefined}
                                  disabled={!detail} onClick={() => setOpenForm(isOpen ? null : formKey)}>
                                  <span className={s.mono} aria-hidden>{monogram(it.label)}</span>
                                  <span className={s.itemText}>
                                    <span>{it.label}</span>
                                    {(it.note || needle) && <small>{[it.note, needle && c.short].filter(Boolean).join(" · ")}</small>}
                                  </span>
                                  {(it.opens || it.closes || it.status) && <FormStatus opens={it.opens} closes={it.closes} status={it.status} />}
                                  {detail && <Icon name="chevronDown" size={16} className={s.formChevron} />}
                                </button>
                              </th>
                              <td data-label="Opens">{opens ? <time dateTime={it.opens ?? undefined}>{opens}</time> : <span className={s.tba}>To be announced</span>}</td>
                              <td data-label="Closes">{closes ? <time dateTime={it.closes ?? undefined}>{closes}</time> : <span className={s.tba}>To be announced</span>}</td>
                              <td className={s.formAction} aria-hidden={isOpen && detail ? true : undefined} inert={isOpen && detail ? true : undefined}>
                                <Link href={href} className={s.apply} {...(isExternal(href) ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                                  aria-label={isExternal(href) ? `Apply for ${it.label} on the official site (opens in a new tab)` : `${it.label} details`}>
                                  {isExternal(href) ? "Apply" : "Details"}<Icon name="arrowRight" size={14} />
                                </Link>
                              </td>
                            </motion.tr>
                            {isOpen && detail && (
                              <tr className={s.detailRow}>
                                <td colSpan={4}>
                                  <motion.div id={detailId} className={s.detail} role="region" aria-label={`About ${it.label}`}
                                    initial={reduce ? false : { opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}>
                                    <div className={s.detailInner}>
                                      <div className={s.detailMain}>
                                        <p className={s.detailAbout}>{detail.about}</p>
                                        <dl className={s.detailFacts}>
                                          <div><dt>Exam name</dt><dd>{it.label}</dd></div>
                                          {it.note && <div><dt>Conducted by</dt><dd>{it.note}</dd></div>}
                                          <div><dt>Application window</dt><dd>{opens && closes ? `${opens} – ${closes}` : "To be announced"}</dd></div>
                                        </dl>
                                      </div>
                                      <div className={s.detailBlock}>
                                        <h4>Who can apply</h4>
                                        <ul>{detail.eligibility.map((e) => <li key={e}>{e}</li>)}</ul>
                                      </div>
                                      <div className={s.detailBlock}>
                                        <h4>Exam pattern</h4>
                                        <p>{detail.pattern}</p>
                                      </div>
                                    </div>
                                    <div className={s.detailFoot}>
                                      <small>Summary only. The official notice has the final rules, age limits and relaxations.</small>
                                      <Link href={href} className={s.apply} {...(isExternal(href) ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
                                        {isExternal(href) ? `Apply for ${it.label}` : "See details"}<Icon name="arrowRight" size={14} />
                                      </Link>
                                    </div>
                                  </motion.div>
                                </td>
                              </tr>
                            )}
                            </Fragment>
                          );
                        })}
                        {formRows.length === 0 && (
                          <tr><td colSpan={4} className={s.noMatch}>No forms match “{q.trim()}”. Try the exam name or the body that runs it.</td></tr>
                        )}
                      </motion.tbody>
                    </table>
                  ) : (
                    <motion.ul className={s.list} initial={reduce ? false : "hidden"} animate="show"
                      variants={{ hidden: {}, show: { transition: { staggerChildren: 0.03, delayChildren: 0.05 } } }}>
                      {cat[sec.key].map((it) => (
                        <motion.li key={it.label} variants={{ hidden: { opacity: 0, y: 8 }, show: { opacity: 1, y: 0, transition: { duration: 0.22 } } }}>
                          <Link href={itemHref(cat, sec, it)} className={s.item} {...(isExternal(itemHref(cat, sec, it)) ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
                            <span className={s.mono} aria-hidden>{monogram(it.label)}</span>
                            <span className={s.itemText}>
                              <span>{it.label}</span>
                              {it.note && <small>{it.note}</small>}
                            </span>
                            <Icon name="arrowRight" size={14} className={s.itemArrow} />
                          </Link>
                        </motion.li>
                      ))}
                    </motion.ul>
                    )}
                </motion.div>
              </AnimatePresence>
            </section>
          </div>
        ))}
        {/* Dim the page under the open panel, so it clearly sits over the content. Clicking the dimmed area closes it. */}
        {sec && <div className={s.scrim} aria-hidden onClick={() => setTab(null)} />}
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

type Cat = Category;
type Sec = (typeof CATEGORY_SECTIONS)[number];

/** Two-letter badge for an item: initials of the first two words, or the first two letters of one word. */
const monogram = (label: string) => {
  const words = label.replace(/[^\p{L}\p{N} ]/gu, " ").split(/\s+/).filter(Boolean);
  const [a = "?", b] = words;
  return (b ? a.charAt(0) + b.charAt(0) : a.slice(0, 2)).toUpperCase();
};

/** Panel heading: the category's icon, section name, full category name, and "View all". */
function PanelHead({ cat, sec, search, eyebrow }: { cat: Cat; sec: Sec; search?: ReactNode; eyebrow?: string }) {
  const [icon] = TILE_ICON[cat.slug] ?? (["cap", "#2563eb"] as const);
  return (
    <div className={s.head}>
      <span className={s.headIcon} aria-hidden><Icon name={icon} size={22} /></span>
      <div className={s.headText}>
        <span className={s.eyebrow}>{eyebrow ?? ("title" in sec ? sec.title : "Application forms")}</span>
        <b id="category-panel-title">{cat.label}</b>
      </div>
      {search}
      <Link href={`/category/${cat.slug}#${sec.id}`} className={s.all}>View all <Icon name="arrowRight" size={14} /></Link>
    </div>
  );
}
