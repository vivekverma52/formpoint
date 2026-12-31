"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Button, Chip, Icon, useToast, type IconName } from "@/components/ui";
import { AgencyRank } from "@/components/college/AgencyRank";
import { Monogram } from "@/components/college/Monogram";
import { MAX_COMPARE, toggleCompare, useCompare } from "@/components/shortlist/stores";
import { COURSES, STREAMS } from "@/lib/data/sample";
import { FEE_BANDS, PACKAGE_STEPS, RATING_STEPS } from "@/lib/filters";
import { inr, programmeFor } from "@/lib/format";
import { headlineRank } from "@/lib/rankings";
import type { College, CourseKey, FeeBand, Ownership, Stream } from "@/lib/types";
import s from "./UniversityExplorer.module.css";

type SortCol = "nirf" | "fee" | "rating";

interface Filters {
  stream?: Stream;
  state?: string;
  city?: string;
  rank?: number;
  course?: CourseKey;
  ownership?: Ownership;
  fee?: FeeBand;
  minPackage?: number;
  minRating?: number;
  q: string;
}

const PAGE = 5;
const PAGE_EXPANDED = 10;

const streamOfCourse = new Map(COURSES.map((k) => [k.key, k.stream]));
/** Same stream test as the /colleges listing: a college counts for every stream it teaches. */
const teaches = (c: College, st: Stream) => c.stream === st || c.programmes.some((p) => streamOfCourse.get(p.course) === st);

function matches(c: College, f: Filters): boolean {
  const band = FEE_BANDS.find((b) => b.id === f.fee);
  const q = f.q.trim().toLowerCase();
  return (
    (!f.stream || teaches(c, f.stream)) &&
    (!f.state || c.state === f.state) &&
    (!f.city || c.city === f.city) &&
    (!f.rank || c.nirf === f.rank) &&
    (!f.course || c.programmes.some((p) => p.course === f.course)) &&
    (!f.ownership || c.ownership === f.ownership) &&
    (!band || band.test(programmeFor(c, f.course).feePerYear)) &&
    (!f.minPackage || (c.averageLpa ?? 0) >= f.minPackage) &&
    (!f.minRating || c.rating >= f.minRating) &&
    (!q || [c.name, c.fullName, c.short, c.city, c.state].join(" ").toLowerCase().includes(q))
  );
}

/** Page numbers with ellipses: 1 … 4 5 6 … 10. */
function pageList(cur: number, total: number): (number | "gap")[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const keep = [...new Set([1, total, cur - 1, cur, cur + 1])].filter((n) => n >= 1 && n <= total).sort((a, b) => a - b);
  const out: (number | "gap")[] = [];
  keep.forEach((n, i) => {
    const prev = keep[i - 1];
    if (prev !== undefined && n - prev > 1) out.push("gap");
    out.push(n);
  });
  return out;
}

/**
 * Home "Top universities" explorer: quick compare (A vs B),
 * dropdown filters with live counts, more filters, sortable table, view more and pagination.
 * Filters run in the browser over the list passed in (small); swap for the search API when it lands.
 */
export function UniversityExplorer({ colleges }: { colleges: College[] }) {
  const toast = useToast();
  const picked = useCompare();
  const [f, setF] = useState<Filters>({ q: "" });
  const [sort, setSort] = useState<{ col: SortCol; dir: 1 | -1 }>({ col: "nirf", dir: 1 });
  const [expanded, setExpanded] = useState(false);
  const [page, setPage] = useState(1);
  const [moreOpen, setMoreOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const moreId = useId();

  const set = (patch: Partial<Filters>) => {
    setF((p) => ({ ...p, ...patch }));
    setPage(1);
    if ("stream" in patch) writeStreamToUrl(patch.stream);
  };
  const clearAll = () => { setF({ q: "" }); setPage(1); writeStreamToUrl(undefined); };
  /** ?stream= in the address (e.g. from the header College menu) sets the Stream filter. */
  const applyUrlStream = (st: Stream | undefined) => {
    setF((p) => (p.stream === st ? p : { ...p, stream: st }));
    setPage(1);
  };

  const pool = colleges;
  /** How many rows a value would give, with every other filter kept. */
  const countWith = (patch: Partial<Filters>) => pool.filter((c) => matches(c, { ...f, ...patch })).length;

  const rows = useMemo(() => {
    const val = (c: College) =>
      sort.col === "nirf" ? c.nirf : sort.col === "fee" ? programmeFor(c, f.course).feePerYear : c.rating;
    return pool.filter((c) => matches(c, f)).sort((a, b) => (val(a) - val(b)) * sort.dir || a.nirf - b.nirf);
  }, [pool, f, sort]);

  const per = expanded ? PAGE_EXPANDED : PAGE;
  const pages = Math.max(1, Math.ceil(rows.length / per));
  const cur = Math.min(page, pages);
  const shown = rows.slice((cur - 1) * per, cur * per);

  useEffect(() => { wrap.current?.scrollTo({ top: 0 }); }, [cur, per]);

  const uniq = (xs: string[]) => [...new Set(xs)].sort((a, b) => a.localeCompare(b));
  const states = uniq(pool.map((c) => c.state));
  const cities = uniq(pool.filter((c) => !f.state || c.state === f.state).map((c) => c.city));
  /** Every NIRF rank that appears in the list, lowest first. */
  const ranks = [...new Set(pool.map((c) => c.nirf))].sort((a, b) => a - b);
  const courses = COURSES.filter((k) => pool.some((c) => c.programmes.some((p) => p.course === k.key)));

  const advanced = f.minPackage !== undefined ? 1 : 0;
  const streamLabel = f.stream ? (STREAMS.find((x) => x.key === f.stream)?.label ?? f.stream) : undefined;
  const noun = rows.length === 1 ? "college" : "colleges";

  const active: { key: string; label: string; clear: Partial<Filters> }[] = [];
  if (f.stream) active.push({ key: "stream", label: STREAMS.find((x) => x.key === f.stream)?.label ?? f.stream, clear: { stream: undefined } });
  if (f.state) active.push({ key: "state", label: f.state, clear: { state: undefined, city: undefined } });
  if (f.city) active.push({ key: "city", label: f.city, clear: { city: undefined } });
  if (f.rank) active.push({ key: "rank", label: `Rank #${f.rank}`, clear: { rank: undefined } });
  if (f.course) active.push({ key: "course", label: f.course, clear: { course: undefined } });
  if (f.ownership) active.push({ key: "own", label: f.ownership, clear: { ownership: undefined } });
  if (f.fee) active.push({ key: "fee", label: FEE_BANDS.find((b) => b.id === f.fee)?.label ?? f.fee, clear: { fee: undefined } });
  if (f.minPackage) active.push({ key: "pkg", label: `₹${f.minPackage} LPA+ average`, clear: { minPackage: undefined } });
  if (f.minRating) active.push({ key: "rate", label: `${f.minRating}★ and up`, clear: { minRating: undefined } });
  if (f.q.trim()) active.push({ key: "q", label: `“${f.q.trim()}”`, clear: { q: "" } });

  const onCompare = (c: College) => {
    const r = toggleCompare(c.slug);
    if (r === "full") toast.show(`You can compare up to ${MAX_COMPARE} colleges. Remove one first.`);
  };

  const sortBy = (col: SortCol) => {
    setSort((p) => (p.col === col ? { col, dir: p.dir === 1 ? -1 : 1 } : { col, dir: col === "nirf" || col === "fee" ? 1 : -1 }));
    setPage(1);
  };

  const toggleExpanded = () => {
    // Keep the first visible row in view when the page size changes.
    const first = (cur - 1) * per;
    const next = !expanded;
    setExpanded(next);
    setPage(Math.floor(first / (next ? PAGE_EXPANDED : PAGE)) + 1);
  };

  const bySlug = new Map(colleges.map((c) => [c.slug, c]));
  const pickedColleges = picked.map((slug) => bySlug.get(slug)).filter((c): c is College => Boolean(c));

  return (
    <div id="all-streams" className={s.explorer}>
      <Suspense fallback={null}><UrlStream onStream={applyUrlStream} /></Suspense>
      {/* One toolbar card: heading, search and quick compare on one line, then every filter on the next. */}
      <div className={s.toolbar}>
      <div className={s.top}>
        {/* The chosen stream is the heading, so the Stream column can hide while it is set. */}
        <div className={s.title} data-stream={f.stream?.toLowerCase()}>
          <h3 key={f.stream ?? "all"}>{streamLabel ?? "All streams"}</h3>
          <p aria-live="polite"><b>{rows.length}</b> {noun}</p>
        </div>
        <label className={s.search}>
          <Icon name="search" size={15} />
          <input type="search" value={f.q} onChange={(e) => set({ q: e.target.value })} placeholder="Search name or city" aria-label="Search by name or city" />
        </label>
        <QuickCompare colleges={colleges} picked={pickedColleges} onToggle={onCompare} />
      </div>

      <div className={s.bar} role="group" aria-label="Filters">
        <FilterMenu label="Stream" icon="grid" value={f.stream} onChange={(v) => set({ stream: v as Stream | undefined })}
          options={STREAMS.map((x) => ({ value: x.key, label: x.label, count: countWith({ stream: x.key }) }))} />
        <FilterMenu label="State" icon="pin" value={f.state} onChange={(v) => set({ state: v, city: undefined })}
          options={states.map((x) => ({ value: x, label: x, count: countWith({ state: x, city: undefined }) }))} />
        <FilterMenu label="City" icon="pin" value={f.city} onChange={(v) => set({ city: v })}
          options={cities.map((x) => ({ value: x, label: x, count: countWith({ city: x }) }))} />
        <FilterMenu label="Rank" icon="trophy" value={f.rank ? String(f.rank) : undefined} onChange={(v) => set({ rank: v ? Number(v) : undefined })}
          options={ranks.map((n) => ({ value: String(n), label: `Rank #${n}`, count: countWith({ rank: n }) }))} />
        <FilterMenu label="Course" icon="cap" value={f.course} onChange={(v) => set({ course: v as CourseKey | undefined })}
          options={courses.map((k) => ({ value: k.key, label: k.key, count: countWith({ course: k.key }) }))} />
        <FilterMenu label="Ownership" icon="building" value={f.ownership} onChange={(v) => set({ ownership: v as Ownership | undefined })}
          options={(["Government", "Private"] as const).map((o) => ({ value: o, label: o, count: countWith({ ownership: o }) }))} />
        <FilterMenu label="Rating" icon="star" value={f.minRating ? String(f.minRating) : undefined} onChange={(v) => set({ minRating: v ? Number(v) : undefined })}
          options={RATING_STEPS.map((n) => ({ value: String(n), label: `${n}★ and up`, count: countWith({ minRating: n }) }))} />
        <FilterMenu label="Fees" icon="rupee" value={f.fee} onChange={(v) => set({ fee: v as FeeBand | undefined })}
          options={FEE_BANDS.map((b) => ({ value: b.id, label: b.label, count: countWith({ fee: b.id }) }))} />
        <button type="button" className={s.moreBtn} aria-expanded={moreOpen} aria-controls={moreId} onClick={() => setMoreOpen((o) => !o)}>
          <Icon name="filter" size={15} /> More filters
          {advanced > 0 && <span className={s.badge}>{advanced}</span>}
          <Icon name="chevronDown" size={14} className={s.chev} />
        </button>
      </div>
      </div>

      {moreOpen && (
        <div id={moreId} className={s.more}>
          <ChipGroup legend="Average package">
            {PACKAGE_STEPS.map((n) => (
              <Chip key={n} activeTone="blue" pressed={f.minPackage === n} onClick={() => set({ minPackage: f.minPackage === n ? undefined : n })}>₹{n} LPA+</Chip>
            ))}
          </ChipGroup>
        </div>
      )}

      {active.length > 0 && (
        <div className={s.active}>
          {active.map((a) => (
            <Chip key={a.key} removable onClick={() => set(a.clear)} aria-label={`Remove filter ${a.label}`}>{a.label}</Chip>
          ))}
          <button type="button" className={s.clear} onClick={clearAll}>Clear all</button>
        </div>
      )}

      <div ref={wrap} className={s.tableWrap} role="region" aria-label="Colleges table" tabIndex={0}>
        <table className={s.table}>
          <caption className="sr-only">
            {streamLabel ?? "All streams"} colleges, sorted by {sort.col === "nirf" ? "rank" : sort.col}. Page {cur} of {pages}.
          </caption>
          <thead>
            <tr>
              <SortTh col="nirf" sort={sort} onSort={sortBy}>Rank</SortTh>
              <th scope="col">College</th>
              <th scope="col">Ranking</th>
              {!f.stream && <th scope="col">Stream</th>}
              <SortTh col="fee" sort={sort} onSort={sortBy}>Fees / yr</SortTh>
              <SortTh col="rating" sort={sort} onSort={sortBy}>Rating</SortTh>
              <th scope="col" className={s.right}>Compare</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((c) => {
              const on = picked.includes(c.slug);
              return (
                <tr key={c.slug} data-picked={on ? "" : undefined}>
                  <td><span className={s.rank} data-top={c.nirf <= 3 ? c.nirf : undefined}>#{c.nirf}</span></td>
                  <th scope="row">
                    <span className={s.inst}>
                      <Monogram text={c.short} size="sm" stream={c.stream} logo={c.logo} />
                      <span className={s.instText}>
                        <Link href={`/college/${c.slug}`}>{c.name}</Link>
                        <span>{c.city}, {c.state} · {c.ownership}</span>
                      </span>
                    </span>
                  </th>
                  <td><AgencyRank data={headlineRank(c)} /></td>
                  {!f.stream && <td><span className={s.stream} data-stream={c.stream.toLowerCase()}>{c.stream}</span></td>}
                  <td className={s.num}>{inr(programmeFor(c, f.course).feePerYear)}</td>
                  <td className={s.num}><span className={s.star} aria-hidden>★</span> {c.rating.toFixed(1)}</td>
                  <td className={s.right}>
                    <button type="button" className={s.cmp} aria-pressed={on} onClick={() => onCompare(c)}
                      aria-label={on ? `Remove ${c.name} from compare` : `Add ${c.name} to compare`}>
                      <Icon name={on ? "check" : "compare"} size={14} /> {on ? "Added" : "Compare"}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {rows.length === 0 && (
          <div className={s.empty}>
            <p>No colleges match these filters.</p>
            <Button variant="secondary" size="sm" onClick={clearAll}>Clear all filters</Button>
          </div>
        )}
      </div>

      {rows.length > 0 && (
        <div className={s.foot}>
          <p className={s.range}>
            Showing <b>{(cur - 1) * per + 1}–{Math.min(cur * per, rows.length)}</b> of <b>{rows.length}</b>
          </p>
          {rows.length > PAGE ? (
            <button type="button" className={s.viewMore} aria-expanded={expanded} onClick={toggleExpanded}>
              {expanded ? "View less" : "View more"}
              <Icon name="chevronDown" size={15} className={s.chev} />
            </button>
          ) : <span />}
          {pages > 1 ? (
            <nav className={s.pager} aria-label="Table pages">
              <button type="button" onClick={() => setPage(cur - 1)} disabled={cur === 1} aria-label="Previous page"><Icon name="chevronLeft" size={15} /></button>
              {pageList(cur, pages).map((n, i) =>
                n === "gap" ? <span key={`g${i}`} className={s.gap} aria-hidden>…</span> : (
                  <button key={n} type="button" onClick={() => setPage(n)} aria-current={n === cur ? "page" : undefined} aria-label={`Page ${n}`}>{n}</button>
                ),
              )}
              <button type="button" onClick={() => setPage(cur + 1)} disabled={cur === pages} aria-label="Next page"><Icon name="chevronRight" size={15} /></button>
            </nav>
          ) : <span />}
        </div>
      )}
      {/* {rows.length > 0 && <p className={s.note}>Ranks other than NIRF are sample values for this preview.</p>} */}
    </div>
  );
}

function ChipGroup({ legend, children }: { legend: string; children: ReactNode }) {
  return (
    <fieldset className={s.group}>
      <legend>{legend}</legend>
      <div>{children}</div>
    </fieldset>
  );
}

function SortTh({ col, sort, onSort, children }: { col: SortCol; sort: { col: SortCol; dir: 1 | -1 }; onSort: (c: SortCol) => void; children: ReactNode }) {
  const on = sort.col === col;
  return (
    <th scope="col" aria-sort={on ? (sort.dir === 1 ? "ascending" : "descending") : undefined}>
      <button type="button" className={s.sortBtn} data-on={on ? "" : undefined} onClick={() => onSort(col)}>
        {children}
        <Icon name="chevronDown" size={13} className={s.sortIcon} data-dir={on ? sort.dir : undefined} />
      </button>
    </th>
  );
}

/** "College A  VS  College B" — reads and writes the same compare list as the table and the tray. */
function QuickCompare({ colleges, picked, onToggle }: { colleges: College[]; picked: College[]; onToggle: (c: College) => void }) {
  const slots = [picked[0], picked[1]];
  const extra = picked.length - 2;
  const options = colleges.filter((c) => !picked.includes(c)).map((c) => ({ value: c.slug, label: c.name }));
  const add = (slug?: string) => { const c = colleges.find((x) => x.slug === slug); if (c) onToggle(c); };

  return (
    <div className={s.vs} role="group" aria-label="Quick compare">
      {slots.map((c, i) => (
        <span key={c?.slug ?? `empty${i}`} className={s.slotWrap}>
          {i === 1 && <span className={s.vsMark} aria-hidden>VS</span>}
          {c ? (
            <span className={s.slot}>
              <Monogram text={c.short} size="xs" stream={c.stream} logo={c.logo} />
              <span className={s.slotName}>{c.name}</span>
              <button type="button" className={s.slotX} onClick={() => onToggle(c)} aria-label={`Remove ${c.name} from compare`}><Icon name="close" size={12} /></button>
            </span>
          ) : (
            <FilterMenu variant="slot" label={i === 0 ? "Pick a college" : "Pick another"} icon="compare" options={options} onChange={add} align={i === 1 ? "end" : "start"} />
          )}
        </span>
      ))}
      {extra > 0 && <span className={s.extra}>+{extra}</span>}
      {picked.length >= 2
        ? <Button href="/compare" size="sm" variant="primary" iconRight="arrowRight">Compare</Button>
        : <Button variant="secondary" size="sm" disabled title="Pick two colleges to compare">Compare</Button>}
    </div>
  );
}

interface Opt { value: string; label: string; count?: number }

/** Dropdown filter: button + listbox popover (arrow keys, Enter, Esc, click outside). Bottom sheet on phones. */
export function FilterMenu({ label, value, options, onChange, icon, variant, align = "start" }: {
  label: string; value?: string; options: Opt[]; onChange: (v?: string) => void; icon?: IconName; variant?: "slot"; align?: "start" | "end";
}) {
  const [open, setOpen] = useState(false);
  const [activeI, setActiveI] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const id = useId();
  const items: Opt[] = variant === "slot" ? options : [{ value: "", label: `All` }, ...options];
  const current = options.find((o) => o.value === value);

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    list.current?.focus({ preventScroll: true });
    list.current?.querySelector(`[data-i="${activeI}"]`)?.scrollIntoView({ block: "nearest" });
  }, [open, activeI]);

  const show = () => { setActiveI(Math.max(0, items.findIndex((o) => o.value === (value ?? "")))); setOpen(true); };
  const pick = (o: Opt) => { onChange(o.value || undefined); setOpen(false); btn.current?.focus(); };
  const onKey = (e: KeyboardEvent) => {
    const last = items.length - 1;
    if (e.key === "ArrowDown") { e.preventDefault(); setActiveI((i) => Math.min(last, i + 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActiveI((i) => Math.max(0, i - 1)); }
    else if (e.key === "Home") { e.preventDefault(); setActiveI(0); }
    else if (e.key === "End") { e.preventDefault(); setActiveI(last); }
    else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); const o = items[activeI]; if (o) pick(o); }
    else if (e.key === "Escape") { e.preventDefault(); setOpen(false); btn.current?.focus(); }
    else if (e.key === "Tab") setOpen(false);
  };

  return (
    <div ref={root} className={s.menu} data-variant={variant}>
      <button ref={btn} type="button" className={s.trigger} data-on={current ? "" : undefined} title={current ? `${label}: ${current.label}` : undefined}
        aria-haspopup="listbox" aria-expanded={open} aria-controls={open ? `${id}-list` : undefined}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={(e) => { if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); show(); } }}>
        {icon && <Icon name={icon} size={15} />}
        <span className={s.trigLabel}>{label}</span>
        {current && <><span className={s.onDot} aria-hidden /><span className="sr-only">: {current.label}</span></>}
        <Icon name="chevronDown" size={14} className={s.chev} />
      </button>
      {open && (
        <ul ref={list} id={`${id}-list`} role="listbox" tabIndex={-1} aria-label={label} data-align={align}
          aria-activedescendant={`${id}-o${activeI}`} className={s.pop} onKeyDown={onKey}>
          {items.map((o, i) => {
            const sel = (value ?? "") === o.value && (o.value !== "" || !current);
            return (
              <li key={o.value || "all"} id={`${id}-o${i}`} data-i={i} role="option" aria-selected={sel}
                data-active={i === activeI ? "" : undefined} data-empty={o.count === 0 ? "" : undefined}
                onPointerEnter={() => setActiveI(i)} onClick={() => pick(o)}>
                <span className={s.optLabel}>{o.label}</span>
                {o.count !== undefined && <span className={s.count}>{o.count}</span>}
                {sel && <Icon name="check" size={14} />}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/** Keeps ?stream= in the address bar in step with the Stream filter (no navigation, no scroll; drops #all-streams so it doesn't re-jump). */
function writeStreamToUrl(st: Stream | undefined) {
  const url = new URL(window.location.href);
  if (st) url.searchParams.set("stream", st);
  else url.searchParams.delete("stream");
  window.history.replaceState(null, "", url.pathname + url.search);
}

/**
 * Reads ?stream= (e.g. /?stream=Engineering#all-streams from the header College menu) and hands it to the
 * explorer, now and whenever it changes. Kept in its own Suspense boundary so the table still renders on the server.
 */
function UrlStream({ onStream }: { onStream: (st: Stream | undefined) => void }) {
  const raw = useSearchParams().get("stream");
  const st = STREAMS.find((x) => x.key === raw)?.key;
  const cb = useRef(onStream);
  cb.current = onStream;
  useEffect(() => {
    cb.current(st);
    // Arrived from the header menu (…#all-streams): bring the filtered table into view once it has updated.
    if (window.location.hash !== "#all-streams") return;
    const id = requestAnimationFrame(() => {
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      document.getElementById("all-streams")?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    });
    return () => cancelAnimationFrame(id);
  }, [st]);
  return null;
}
