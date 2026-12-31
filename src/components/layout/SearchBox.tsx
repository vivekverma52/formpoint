"use client";
import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { Icon } from "@/components/ui";
import { cx } from "@/lib/cx";
import { collegesHref } from "@/lib/filters";
import s from "./SearchBox.module.css";

export interface CourseSuggestionSource { name: string; collegeCount: number }
export interface DistrictSuggestionSource { id: string; name: string; collegeCount: number }

interface Suggestion { href: string; label: string; sub?: string; kind: "College" | "Exam form" | "Course" | "City" }

interface CollegeSuggestionRow { slug: string; name: string; stateName: string | null }
interface ExamSuggestionRow { code: string; name: string; shortName: string | null; cycleStatus: string | null }

const CYCLE_STATUS_LABEL: Record<string, string> = {
  FORM_OPEN: "Form open now",
  ANNOUNCED: "Announced",
  FORM_CLOSED: "Form closed",
  ADMIT_CARD: "Admit card out",
  RESULT_OUT: "Result out",
};

/**
 * Accessible combobox (WAI-ARIA 1.2 pattern): arrow keys move, Enter opens, Escape closes.
 * Four real suggestion kinds, no fake sample data anywhere in this component any more:
 * - College: live, acronym/trigram-aware (`CollegeRepository#autocomplete`)
 * - Exam form: live (`GET /exams?q=`)
 * - Course / City: `college.course.name` / `ref.district` actually in use (`GET
 *   /ref/course-names`, `GET /ref/districts/summary`) -- small enough (a few hundred rows) to
 *   fetch once server-side and filter here, same posture as the old fake COURSES/CITIES arrays
 *   this replaced, just backed by what's actually in the database.
 */
export function SearchBox({
  variant = "header",
  placeholder = "Search colleges, exams, courses, cities",
  courses = [],
  districts = [],
}: {
  variant?: "header" | "hero";
  placeholder?: string;
  courses?: CourseSuggestionSource[];
  districts?: DistrictSuggestionSource[];
}) {
  const router = useRouter();
  const id = useId();
  const listId = `${id}-list`;
  const [q, setQ] = useState("");
  const [liveItems, setLiveItems] = useState<Suggestion[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const blurTimer = useRef<number | undefined>(undefined);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const t = q.trim();
    if (!t) { setLiveItems([]); abortRef.current?.abort(); return; }
    const debounce = window.setTimeout(() => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      Promise.all([
        fetch(`/api/colleges/autocomplete?q=${encodeURIComponent(t)}&limit=5`, { signal: controller.signal })
          .then((r) => (r.ok ? r.json() : [])).catch(() => []) as Promise<CollegeSuggestionRow[]>,
        fetch(`/api/exams?q=${encodeURIComponent(t)}`, { signal: controller.signal })
          .then((r) => (r.ok ? r.json() : [])).catch(() => []) as Promise<ExamSuggestionRow[]>,
      ]).then(([colleges, exams]) => {
        if (controller.signal.aborted) return;
        setLiveItems([
          ...colleges.slice(0, 4).map((c): Suggestion => ({
            href: `/college/${c.slug}`, label: c.name, sub: c.stateName ?? undefined, kind: "College",
          })),
          ...exams.slice(0, 2).map((e): Suggestion => ({
            href: `/exams/${e.code}`, label: e.shortName || e.name,
            sub: e.cycleStatus ? CYCLE_STATUS_LABEL[e.cycleStatus] ?? e.cycleStatus : undefined,
            kind: "Exam form",
          })),
        ]);
      });
    }, 150);
    return () => window.clearTimeout(debounce);
  }, [q]);

  // Course/city are small reference lists (a few hundred rows total) fetched once server-side,
  // so matching against them is a cheap client-side substring filter -- no network round trip.
  const refItems = useMemo<Suggestion[]>(() => {
    const t = q.trim().toLowerCase();
    if (!t) return [];
    return [
      ...courses.filter((c) => c.name.toLowerCase().includes(t)).slice(0, 2).map((c): Suggestion => ({
        href: collegesHref({ course: c.name }), label: `${c.name} colleges`,
        sub: `${c.collegeCount} college${c.collegeCount === 1 ? "" : "s"}`, kind: "Course",
      })),
      ...districts.filter((d) => d.name.toLowerCase().includes(t)).slice(0, 2).map((d): Suggestion => ({
        href: collegesHref({ city: d.name, districtId: d.id }), label: `Colleges in ${d.name}`,
        sub: `${d.collegeCount} college${d.collegeCount === 1 ? "" : "s"}`, kind: "City",
      })),
    ];
  }, [q, courses, districts]);

  const items = useMemo(() => [...liveItems, ...refItems].slice(0, 8), [liveItems, refItems]);

  useEffect(() => {
    if (!items.length) return;
    const t = window.setTimeout(() => items.forEach((it) => router.prefetch(it.href)), 250);
    return () => window.clearTimeout(t);
  }, [items, router]);

  const go = (href: string) => { setOpen(false); setQ(""); router.push(href); };
  const submit = () => { const v = q.trim(); if (v) go(collegesHref({ q: v })); };

  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      if (!items.length) return;
      e.preventDefault(); setOpen(true);
      const next = (active + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length;
      setActive(next);
      router.prefetch(items[next]!.href);
    } else if (e.key === "Enter") {
      e.preventDefault();
      const pick = items[active];
      if (open && pick) go(pick.href); else submit();
    } else if (e.key === "Escape") {
      setOpen(false); setActive(-1);
    }
  };

  const ICON_FOR: Record<Suggestion["kind"], Parameters<typeof Icon>[0]["name"]> = {
    College: "cap", "Exam form": "form", Course: "cap", City: "pin",
  };

  const showList = open && items.length > 0;
  return (
    <form role="search" className={cx(s.box, s[variant], "light-surface")} onSubmit={(e) => { e.preventDefault(); submit(); }}>
      <Icon name="search" size={variant === "hero" ? 18 : 16} className={s.icon} />
      <label htmlFor={`${id}-input`} className="sr-only">Search</label>
      <input
        id={`${id}-input`}
        type="search"
        role="combobox"
        aria-expanded={showList}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={showList && active >= 0 ? `${id}-opt-${active}` : undefined}
        autoComplete="off"
        placeholder={placeholder}
        value={q}
        onChange={(e) => { setQ(e.target.value); setOpen(true); setActive(-1); }}
        onFocus={() => { window.clearTimeout(blurTimer.current); setOpen(true); }}
        onBlur={() => { blurTimer.current = window.setTimeout(() => setOpen(false), 120); }}
        onKeyDown={onKey}
      />
      {variant === "hero" && <button type="submit" className={s.submit}>Search</button>}
      <ul id={listId} role="listbox" className={s.list} hidden={!showList}>
        {items.map((it, i) => (
          <li key={it.href + it.label} id={`${id}-opt-${i}`} role="option" aria-selected={i === active}
            onMouseDown={(e) => e.preventDefault()} onMouseEnter={() => router.prefetch(it.href)} onClick={() => go(it.href)} className={s.option}>
            <Icon name={ICON_FOR[it.kind]} />
            <span className={s.label}>{it.label}{it.sub ? <span className="mute"> · {it.sub}</span> : null}</span>
            <span className={s.kind}>{it.kind}</span>
          </li>
        ))}
      </ul>
    </form>
  );
}
