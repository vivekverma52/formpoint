"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Button, Icon } from "@/components/ui";
import { directoryHref, useApplyToCollege, useResumeApply } from "@/components/home/CouponTickets";
import type { CouponCollege } from "@/lib/data/sample";
import s from "./CouponDirectory.module.css";

type Filters = { q: string; city: string; course: string };
type SortKey = "name" | "city";
type Sort = { key: SortKey; dir: 1 | -1 };

/** Rows per page: one screen-and-a-bit on a laptop; the pager takes over past that. */
const PAGE = 20;
/** City chips shown before the rest move into a "More cities" menu. */
const CHIP_CITIES = 6;

const norm = (v: string) => v.toLowerCase().normalize("NFKD").replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();

/** Count of each value, most common first, then A–Z. */
function tally(values: string[]): [string, number][] {
  const m = new Map<string, number>();
  for (const v of values) if (v) m.set(v, (m.get(v) ?? 0) + 1);
  return [...m].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}

/** Page numbers with gaps: 1 … 4 5 6 … 12. */
function pages(current: number, total: number): (number | "gap")[] {
  const want = new Set([1, total, current - 1, current, current + 1].filter((n) => n >= 1 && n <= total));
  const out: (number | "gap")[] = [];
  let last = 0;
  for (const n of [...want].sort((a, b) => a - b)) {
    if (n - last > 1) out.push("gap");
    out.push(n);
    last = n;
  }
  return out;
}

/**
 * /coupons: every coupon college in one table -- search, the course the coupon should cover, city, sortable
 * columns and 20 rows a page, so it stays quick to scan at 100+ colleges. Filters, sort and page live in the
 * address, so any view can be shared or bookmarked. On phones each row becomes a compact card.
 */
export function CouponDirectory({ colleges, initial }: { colleges: CouponCollege[]; initial: Filters & { sort?: string; page?: string } }) {
  useResumeApply(colleges);
  const [q, setQ] = useState(initial.q);
  const [city, setCity] = useState(initial.city);
  const [course, setCourse] = useState(initial.course);
  const [sort, setSort] = useState<Sort>(() => {
    const [key, dir] = (initial.sort ?? "").split("-");
    return { key: key === "city" ? "city" : "name", dir: dir === "desc" ? -1 : 1 };
  });
  const [page, setPage] = useState(() => Math.max(1, Number(initial.page) || 1));

  const cities = useMemo(() => tally(colleges.map((c) => c.city)), [colleges]);
  const courses = useMemo(() => tally(colleges.flatMap((c) => c.couponCourses)), [colleges]);
  const chipCities = cities.slice(0, CHIP_CITIES);
  const moreCities = cities.slice(CHIP_CITIES);

  const shown = useMemo(() => {
    const words = norm(q).split(" ").filter(Boolean);
    const rows = colleges.filter((c) => {
      if (city && c.city !== city) return false;
      if (course && !c.couponCourses.includes(course)) return false;
      if (!words.length) return true;
      const hay = norm([c.name, c.short, c.city, ...c.courses].join(" "));
      return words.every((w) => hay.includes(w));
    });
    const val = (c: CouponCollege) => (sort.key === "city" ? `${c.city} ${c.name}` : c.name);
    return [...rows].sort((a, b) => val(a).localeCompare(val(b)) * sort.dir);
  }, [colleges, q, city, course, sort]);

  const totalPages = Math.max(1, Math.ceil(shown.length / PAGE));
  const current = Math.min(page, totalPages);
  const rows = shown.slice((current - 1) * PAGE, current * PAGE);

  // A new search or filter starts again at page 1.
  useEffect(() => { setPage(1); }, [q, city, course]);

  useEffect(() => {
    const p = new URLSearchParams();
    if (q.trim()) p.set("q", q.trim());
    if (city) p.set("city", city);
    if (course) p.set("course", course);
    if (sort.key !== "name" || sort.dir !== 1) p.set("sort", `${sort.key}-${sort.dir === 1 ? "asc" : "desc"}`);
    if (current > 1) p.set("page", String(current));
    window.history.replaceState(null, "", `${window.location.pathname}${p.size ? `?${p}` : ""}`);
  }, [q, city, course, sort, current]);

  const filtered = Boolean(q.trim() || city || course);
  const clear = () => { setQ(""); setCity(""); setCourse(""); };
  const toggleSort = (key: SortKey) => setSort((o) => ({ key, dir: o.key === key ? (o.dir === 1 ? -1 : 1) : 1 }));
  const go = (n: number) => {
    setPage(n);
    document.getElementById("coupon-table")?.scrollIntoView({ block: "start", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };

  const sortHead = (key: SortKey, label: string) => (
    <th scope="col" aria-sort={sort.key === key ? (sort.dir === 1 ? "ascending" : "descending") : "none"}>
      <button type="button" className={s.sortBtn} onClick={() => toggleSort(key)} data-on={sort.key === key ? "" : undefined}>
        {label}
        <Icon name="chevronDown" size={13} className={sort.key === key && sort.dir === -1 ? s.sortUp : undefined} />
      </button>
    </th>
  );

  return (
    <>
      <section className={s.toolbar} aria-label="Find a college">
        <div className={s.row}>
          <label className={s.search}>
            <Icon name="search" size={16} />
            <span className="sr-only">Search colleges</span>
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by college, city or course" />
          </label>
          <label className={s.select}>
            <span className={s.selectLabel}>Coupon for</span>
            <select value={course} onChange={(e) => setCourse(e.target.value)}>
              <option value="">All courses</option>
              {courses.map(([k, n]) => <option key={k} value={k}>{k} ({n})</option>)}
            </select>
            <Icon name="chevronDown" size={14} />
          </label>
        </div>
        <div className={s.cities} role="group" aria-label="City">
          <button type="button" className={s.city} aria-pressed={!city} onClick={() => setCity("")}>All cities<b>{colleges.length}</b></button>
          {chipCities.map(([k, n]) => (
            <button key={k} type="button" className={s.city} aria-pressed={city === k} onClick={() => setCity(city === k ? "" : k)}>
              <Icon name="pin" size={12} />{k}<b>{n}</b>
            </button>
          ))}
          {moreCities.length > 0 && (
            <label className={s.moreCities} data-on={moreCities.some(([k]) => k === city) ? "" : undefined}>
              <span className="sr-only">More cities</span>
              <select value={moreCities.some(([k]) => k === city) ? city : ""} onChange={(e) => setCity(e.target.value)}>
                <option value="">More cities</option>
                {moreCities.map(([k, n]) => <option key={k} value={k}>{k} ({n})</option>)}
              </select>
              <Icon name="chevronDown" size={13} />
            </label>
          )}
          {filtered && <button type="button" className={s.clear} onClick={clear}><Icon name="x" size={13} />Clear filters</button>}
        </div>
      </section>

      {/* For screen readers; on screen the table speaks for itself. */}
      <p className="sr-only" aria-live="polite">{shown.length} {shown.length === 1 ? "college" : "colleges"} with coupons{course ? ` for ${course}` : ""}{city ? ` in ${city}` : ""}</p>

      {shown.length ? (
        <div className={s.tableCard} id="coupon-table">
          <table className={s.table}>
            <caption className="sr-only">Colleges with application coupons</caption>
            <thead>
              <tr>
                {sortHead("name", "College")}
                {sortHead("city", "City")}
                <th scope="col">Courses <span className={s.thHint}>(pick one)</span></th>
                <th scope="col">Coupon</th>
                <th scope="col"><span className="sr-only">Apply</span></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((c) => <CouponRow key={c.slug} college={c} preset={course || undefined} />)}
            </tbody>
          </table>
          {totalPages > 1 && (
            <nav className={s.pager} aria-label="Pages">
              <span className={s.pagerNote}>{(current - 1) * PAGE + 1}–{Math.min(current * PAGE, shown.length)} of {shown.length}</span>
              <div className={s.pagerBtns}>
                <button type="button" onClick={() => go(current - 1)} disabled={current === 1} aria-label="Previous page"><Icon name="chevronLeft" size={15} /></button>
                {pages(current, totalPages).map((n, i) => n === "gap"
                  ? <span key={`g${i}`} className={s.gap}>…</span>
                  : <button key={n} type="button" onClick={() => go(n)} aria-current={n === current ? "page" : undefined}>{n}</button>)}
                <button type="button" onClick={() => go(current + 1)} disabled={current === totalPages} aria-label="Next page"><Icon name="chevronRight" size={15} /></button>
              </div>
            </nav>
          )}
        </div>
      ) : (
        <div className={s.empty}>
          <span className={s.emptyIcon} aria-hidden><Icon name="ticket" size={22} /></span>
          <p className={s.emptyTitle}>No colleges match these filters</p>
          <p className={s.emptyText}>Try another city or course, or clear the search.</p>
          <button type="button" className={s.emptyBtn} onClick={clear}>Clear filters</button>
        </div>
      )}
    </>
  );
}

/** One college: pick a course in the row, then apply. Courses the coupon covers are marked green. */
function CouponRow({ college: c, preset }: { college: CouponCollege; preset?: string }) {
  const first = (preset && c.courses.includes(preset) ? preset : null) ?? c.couponCourses[0] ?? c.courses[0] ?? "";
  const [course, setCourse] = useState(first);
  useEffect(() => { if (preset && c.courses.includes(preset)) setCourse(preset); }, [preset, c.courses]);
  const covered = c.couponCourses.includes(course);
  const discount = covered ? c.discounts?.[course] : undefined;
  const apply = useApplyToCollege();
  const [checking, setChecking] = useState(false);
  const onApply = async () => { setChecking(true); await apply(c, course); setChecking(false); };
  const every = c.couponCourses.length === c.courses.length;

  return (
    <tr>
      <td className={s.colCollege}>
        <span className={s.logo}><Image src={c.logo} alt="" width={80} height={80} /></span>
        <span className={s.collegeText}>
          {c.id ? <Link href={directoryHref(c.id, c.slug)} className={s.name}>{c.name}</Link> : <span className={s.name}>{c.name}</span>}
          <span className={s.cityInline}><Icon name="pin" size={11} />{c.city}</span>
        </span>
      </td>
      <td className={s.colCity}>{c.city}</td>
      <td className={s.colCourses}>
        <div className={s.chips} role="group" aria-label={`Courses at ${c.short}`}>
          {c.courses.map((k) => (
            <button key={k} type="button" className={s.chip} aria-pressed={k === course} onClick={() => setCourse(k)}
              data-coupon={c.couponCourses.includes(k) ? "" : undefined} title={c.couponCourses.includes(k) ? `Coupon applies to ${k}` : `No coupon for ${k}`}>
              {k}
            </button>
          ))}
        </div>
      </td>
      <td className={s.colCoupon}>
        {discount ? <span className={s.discount}>{discount}</span> : null}
        <span className={s.cover} data-every={every ? "" : undefined}>
          <Icon name="ticket" size={13} />{every ? "Every course" : `${c.couponCourses.length} of ${c.courses.length} courses`}
        </span>
      </td>
      <td className={s.colApply}>
        {c.id && !covered ? (
          <Link href={directoryHref(c.id, c.slug)} className={s.viewBtn}>View college</Link>
        ) : (
          <Button variant="primary" size="sm" iconLeft={covered ? "ticket" : undefined} className={covered ? s.applyBtn : s.applyPlain} loading={checking} onClick={onApply}
            aria-label={`${covered ? "Apply with coupon" : "Apply"} to ${c.name}, ${course}`}>
            {covered ? "Apply with coupon" : "Apply"}
          </Button>
        )}
      </td>
    </tr>
  );
}
