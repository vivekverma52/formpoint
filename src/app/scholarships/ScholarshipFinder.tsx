"use client";
import { useDeferredValue, useMemo, useState } from "react";
import { Segmented } from "@/components/ui";
import type { ScholarshipItem } from "@/lib/scholarships";
import s from "./scholarships.module.css";

type Level = "ALL" | "CENTRAL" | "STATE";
const LEVELS: { value: Level; label: string }[] = [{ value: "ALL", label: "All" }, { value: "CENTRAL", label: "Central" }, { value: "STATE", label: "State" }];

const day = (iso: string) => iso.slice(0, 10);
const longDate = (iso: string) => {
  const d = new Date(`${day(iso)}T00:00:00Z`);
  return Number.isNaN(d.getTime()) ? null : d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
};
/** "GENERAL" → "General", but short codes stay as they are: OBC, SC, UG. */
const pretty = (v: string) => (v.length <= 3 ? v.toUpperCase() : v.charAt(0) + v.slice(1).toLowerCase().replace(/_/g, " "));
/** No deadline counts as open. */
const openOn = (i: ScholarshipItem, today: string) => !i.deadline || day(i.deadline) >= today;

/**
 * Search, central/state, state and "open now" filters over the whole catalog. Open schemes come first,
 * soonest deadline first; `today` comes from the server so the first render matches.
 */
export function ScholarshipFinder({ items, today }: { items: ScholarshipItem[]; today: string }) {
  const [q, setQ] = useState("");
  const [level, setLevel] = useState<Level>("ALL");
  const [state, setState] = useState("");
  const [openOnly, setOpenOnly] = useState(false);
  const query = useDeferredValue(q.trim().toLowerCase());

  const states = useMemo(() => [...new Set(items.map((i) => i.stateName).filter((x): x is string => Boolean(x)))].sort(), [items]);

  const shown = useMemo(() => items
    .filter((i) => level === "ALL" || i.level === level)
    .filter((i) => !state || i.stateName === state)
    .filter((i) => !openOnly || openOn(i, today))
    .filter((i) => !query || [i.name, i.provider, i.eligibility, i.stateName, ...i.tags].join(" ").toLowerCase().includes(query))
    .sort((a, b) => Number(openOn(b, today)) - Number(openOn(a, today)) || (a.deadline ?? "9999").localeCompare(b.deadline ?? "9999") || a.name.localeCompare(b.name)),
  [items, level, state, openOnly, query, today]);

  return (
    <div className={s.finder}>
      <div className={s.filters}>
        <label className={s.search}>
          <span className="sr-only">Search scholarships</span>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name, provider or eligibility" />
        </label>
        <Segmented options={LEVELS} value={level} onChange={(v) => { setLevel(v); if (v === "CENTRAL") setState(""); }} label="Scheme type" size="sm" />
        {states.length > 0 && level !== "CENTRAL" && (
          <label className={s.select}>
            <span className="sr-only">State</span>
            <select value={state} onChange={(e) => setState(e.target.value)}>
              <option value="">All states</option>
              {states.map((x) => <option key={x} value={x}>{x}</option>)}
            </select>
          </label>
        )}
        <label className={s.check}>
          <input type="checkbox" checked={openOnly} onChange={(e) => setOpenOnly(e.target.checked)} /> Open now
        </label>
      </div>

      <p className={s.count} role="status">{shown.length === items.length ? `${items.length} scholarships` : `${shown.length} of ${items.length} scholarships`}</p>

      {shown.length === 0 ? (
        <p className={s.none}>No scholarships match these filters.</p>
      ) : (
        <ul className={s.grid}>
          {shown.map((i) => {
            const open = openOn(i, today);
            const date = i.deadline ? longDate(i.deadline) : null;
            return (
              <li key={i.id} className={s.card} data-closed={!open || undefined}>
                <div className={s.top}>
                  <div>
                    <h2 className={s.name}>{i.name}</h2>
                    {i.provider && <div className={s.by}>{i.provider}</div>}
                  </div>
                  {i.level && <span className={s.level}>{i.level === "STATE" && i.stateName ? i.stateName : pretty(i.level)}</span>}
                </div>
                {i.amount && <div className={s.amount}>{i.amount}</div>}
                {i.eligibility && <p className={s.elig}>{i.eligibility}</p>}
                {i.tags.length > 0 && <div className={s.tags}>{i.tags.map((t) => <span key={t}>{pretty(t)}</span>)}</div>}
                <div className={s.foot}>
                  <span className={s.deadline} data-open={open || undefined}>{date ? (open ? `Apply by ${date}` : `Closed ${date}`) : "No fixed deadline"}</span>
                  {i.url && <a href={i.url} target="_blank" rel="noopener noreferrer" className={s.apply}>Official site<span className="sr-only"> for {i.name} (opens in a new tab)</span> ↗</a>}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
