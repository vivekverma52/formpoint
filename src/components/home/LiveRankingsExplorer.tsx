"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { Button, Chip, Icon } from "@/components/ui";
import { Monogram } from "@/components/college/Monogram";
import { toggleCompare, useCompare } from "@/components/shortlist/stores";
import type { RefOption } from "@/lib/backend/types";
import { KNOWN_LOGOS } from "@/lib/data/known-logos";
import { inr } from "@/lib/format";
import type { CourseNameOption, RankingsResult } from "@/lib/rankings-live";
import {
  INSTITUTION_KINDS, OWNERSHIPS, RANKING_BODIES, bodyLabel, kindName, ownershipName, rankingsSearch,
  type RankedCollege, type RankingsQuery,
} from "@/lib/rankings-shared";
import { FilterMenu } from "./UniversityExplorer";
import s from "./UniversityExplorer.module.css";
import ar from "@/components/college/AgencyRank.module.css";

const PAGE = 5;
const PAGE_EXPANDED = 10;

/** Colour tag per agency (the same marks as the sample table). */
const AGENCY_KEY: Record<string, string> = { NIRF: "nirf", INDIA_TODAY: "indiatoday", THE_WEEK: "theweek", OUTLOOK: "outlook" };

type Filters = Omit<RankingsQuery, "page" | "size">;

const initials = (name: string) => {
  const words = name.replace(/[^\p{L}\p{N} ]/gu, " ").split(/\s+/).filter((w) => w && !/^(of|and|the|for)$/i.test(w));
  return words.length > 1 ? words.slice(0, 3).map((w) => w[0]).join("").toUpperCase() : (words[0] ?? "?").slice(0, 3).toUpperCase();
};
const href = (c: RankedCollege) => c.slug ? `/college/${encodeURIComponent(c.slug)}` : `/directory/${encodeURIComponent(c.id)}`;

/**
 * Home "Top universities" table, fully live: GET /colleges/rankings through /api/rankings.
 * Real search/fees/course/stream/state/ownership/type filters, real totalCount-based pagination,
 * real average ratings, real bundled logos where we have one (KNOWN_LOGOS), Monogram initials otherwise.
 *
 * Gap, stated rather than faked: the API doesn't return a per-row "stream" field (ranks/accreditation
 * categories aren't flattened to one value per college), so unlike the old sample table there is no
 * Stream column here when viewing "All streams" -- showing one would mean guessing.
 */
export function LiveRankingsExplorer({
  initial, initialTotal, streams, states, courseNames,
}: { initial: RankedCollege[]; initialTotal: number; streams: RefOption[]; states: RefOption[]; courseNames: CourseNameOption[] }) {
  const [f, setF] = useState<Filters>({ rankingBody: "NIRF" });
  const [page, setPage] = useState(1);
  const [expanded, setExpanded] = useState(false);
  const [rows, setRows] = useState<RankedCollege[]>(initial);
  const [total, setTotal] = useState(initialTotal);
  const [feesInput, setFeesInput] = useState({ min: "", max: "" });
  const [state, setState] = useState<"idle" | "loading" | "error">("idle");
  const picked = useCompare();
  const first = useRef(true);
  const per = expanded ? PAGE_EXPANDED : PAGE;

  useEffect(() => {
    // The server already rendered page 1 with no filters.
    if (first.current) { first.current = false; return; }
    const ctrl = new AbortController();
    setState("loading");
    fetch(`/api/rankings?${rankingsSearch({ ...f, page, size: per })}`, { signal: ctrl.signal })
      .then((r) => r.json() as Promise<RankingsResult>)
      .then((r) => {
        if (r.ok) { setRows(r.items); setTotal(r.totalCount); setState("idle"); }
        else if (r.reason === "empty") { setRows([]); setTotal(0); setState("idle"); }
        else setState("error");
      })
      .catch((e: unknown) => { if ((e as Error).name !== "AbortError") setState("error"); });
    return () => ctrl.abort();
  }, [f, page, per]);

  const set = (patch: Partial<Filters>) => { setF((p) => ({ ...p, ...patch })); setPage(1); };
  const clearAll = () => { setF({ rankingBody: "NIRF" }); setFeesInput({ min: "", max: "" }); setPage(1); };
  /** ?stream= in the address (e.g. from the header College menu, "Engineering") sets the Stream filter. */
  const applyUrlStream = (code: string | undefined) => {
    setF((p) => (p.stream === code ? p : { ...p, stream: code }));
    setPage(1);
  };

  const streamName = streams.find((x) => x.code === f.stream)?.name;
  const active: { key: string; label: string; clear: Partial<Filters> }[] = [];
  if (f.stream) active.push({ key: "stream", label: streamName ?? f.stream, clear: { stream: undefined } });
  if (f.stateCode) active.push({ key: "state", label: states.find((x) => x.code === f.stateCode)?.name ?? f.stateCode, clear: { stateCode: undefined } });
  if (f.rankingBody !== "NIRF") active.push({ key: "body", label: `Ranked by ${bodyLabel(f.rankingBody)}`, clear: { rankingBody: "NIRF" } });
  if (f.course) active.push({ key: "course", label: f.course, clear: { course: undefined } });
  if (f.ownership) active.push({ key: "own", label: ownershipName(f.ownership), clear: { ownership: undefined } });
  if (f.institutionType) active.push({ key: "type", label: kindName(f.institutionType), clear: { institutionType: undefined } });
  if (f.q) active.push({ key: "q", label: `"${f.q}"`, clear: { q: undefined } });
  if (f.minFeesPerYearPaise || f.maxFeesPerYearPaise) {
    const lo = f.minFeesPerYearPaise ? inr(f.minFeesPerYearPaise / 100) : "₹0";
    const hi = f.maxFeesPerYearPaise ? inr(f.maxFeesPerYearPaise / 100) : "any";
    active.push({ key: "fees", label: `Fees ${lo}–${hi}`, clear: { minFeesPerYearPaise: undefined, maxFeesPerYearPaise: undefined } });
  }

  const shown = rows.slice(0, per);
  const from = (page - 1) * per + 1;

  const onCompare = (c: RankedCollege) => {
    const r = toggleCompare(c.slug);
    if (r === "full") { /* same cap as the sample table */ }
  };

  return (
    <div id="all-streams" className={s.explorer}>
      <Suspense fallback={null}><UrlStream streams={streams} onStream={applyUrlStream} /></Suspense>
      <div className={s.top}>
        <div className={s.title} data-stream={streamName?.toLowerCase()}>
          <h3 key={f.stream ?? "all"}>{streamName ?? "All streams"}</h3>
          <p aria-live="polite">{total} college{total === 1 ? "" : "s"}, ranked by <b>{bodyLabel(f.rankingBody)}</b></p>
        </div>
      </div>

      <div className={s.bar} role="group" aria-label="Filters">
        <FilterMenu label="Stream" icon="grid" value={f.stream} onChange={(v) => set({ stream: v })}
          options={streams.map((x) => ({ value: x.code, label: x.name }))} />
        <FilterMenu label="State" icon="pin" value={f.stateCode} onChange={(v) => set({ stateCode: v })}
          options={states.map((x) => ({ value: x.code, label: x.name }))} />
        <FilterMenu label="Rank" icon="trophy" value={f.rankingBody === "NIRF" ? undefined : f.rankingBody} onChange={(v) => set({ rankingBody: v ?? "NIRF" })}
          options={RANKING_BODIES.filter((b) => b.value !== "NIRF").map((b) => ({ value: b.value, label: `Ranked by ${b.label}` }))} />
        <FilterMenu label="Course" icon="cap" value={f.course} onChange={(v) => set({ course: v })}
          options={courseNames.map((c) => ({ value: c.name, label: `${c.name} (${c.collegeCount})` }))} />
        <FilterMenu label="Ownership" icon="building" value={f.ownership} onChange={(v) => set({ ownership: v })} options={OWNERSHIPS} />
        <FilterMenu label="Type" icon="cap" value={f.institutionType} onChange={(v) => set({ institutionType: v })} options={INSTITUTION_KINDS} />
        <label className={s.search}>
          <Icon name="search" size={15} />
          <input type="search" placeholder="Search name or city" aria-label="Search colleges by name or city"
            defaultValue={f.q ?? ""} onChange={(e) => set({ q: e.target.value || undefined })} />
        </label>
        <label className={s.search} aria-label="Fees per year range, in rupees">
          <Icon name="rupee" size={15} />
          <input type="number" min={0} inputMode="numeric" placeholder="Min ₹/yr" value={feesInput.min}
            onChange={(e) => setFeesInput((p) => ({ ...p, min: e.target.value }))}
            onBlur={() => set({ minFeesPerYearPaise: feesInput.min ? Number(feesInput.min) * 100 : undefined })} />
          <span aria-hidden>–</span>
          <input type="number" min={0} inputMode="numeric" placeholder="Max ₹/yr" value={feesInput.max}
            onChange={(e) => setFeesInput((p) => ({ ...p, max: e.target.value }))}
            onBlur={() => set({ maxFeesPerYearPaise: feesInput.max ? Number(feesInput.max) * 100 : undefined })} />
        </label>
      </div>

      {active.length > 0 && (
        <div className={s.active}>
          {active.map((a) => (
            <Chip key={a.key} removable onClick={() => { set(a.clear); if (a.key === "fees") setFeesInput({ min: "", max: "" }); }} aria-label={`Remove filter ${a.label}`}>{a.label}</Chip>
          ))}
          <button type="button" className={s.clear} onClick={clearAll}>Clear all</button>
        </div>
      )}

      <div className={s.tableWrap} role="region" aria-label="Colleges table" tabIndex={0} aria-busy={state === "loading"}
        style={state === "loading" ? { opacity: 0.55, transition: "opacity .15s" } : undefined}>
        <table className={s.table}>
          <caption className="sr-only">{streamName ?? "All streams"} colleges ranked by {bodyLabel(f.rankingBody)}. Page {page}.</caption>
          <thead>
            <tr>
              <th scope="col">Rank</th>
              <th scope="col">College</th>
              <th scope="col">Ranking</th>
              <th scope="col">Fees / yr</th>
              <th scope="col">Rating</th>
              <th scope="col" className={s.right}>Compare</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((c) => {
              const rank = c.rank ?? (Number(c.ranks?.[f.rankingBody]) || null);
              const on = picked.includes(c.slug);
              return (
                <tr key={c.id} data-picked={on ? "" : undefined}>
                  <td><span className={s.rank} data-top={rank && rank <= 3 ? rank : undefined}>{rank ? `#${rank}` : "—"}</span></td>
                  <th scope="row">
                    <span className={s.inst}>
                      <Monogram text={initials(c.name)} size="sm" logo={KNOWN_LOGOS[c.slug]} />
                      <span className={s.instText}>
                        <Link href={href(c)}>{c.name}</Link>
                        <span>{[[c.city, c.stateName].filter(Boolean).join(", "), c.ownership && ownershipName(c.ownership)].filter(Boolean).join(" · ")}</span>
                      </span>
                    </span>
                  </th>
                  <td>
                    {rank ? (
                      <span className={ar.wrap}>
                        <span className={ar.mark} data-agency={AGENCY_KEY[c.rankingBody ?? f.rankingBody]}>{bodyLabel(c.rankingBody ?? f.rankingBody)}</span>
                        <span className={ar.text}><b>#{rank}</b>{c.totalRanked ? ` out of ${c.totalRanked}` : ""} in India</span>
                      </span>
                    ) : "—"}
                  </td>
                  <td className={s.num}>{c.feesPerYearPaise ? inr(c.feesPerYearPaise / 100) : "—"}</td>
                  <td className={s.num}>
                    {c.averageRating != null
                      ? <><span className={s.star} aria-hidden>★</span> {c.averageRating.toFixed(1)} <span>({c.reviewCount})</span></>
                      : <span>No ratings yet</span>}
                  </td>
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
        {state === "error" && (
          <div className={s.empty}>
            <p>Rankings couldn&apos;t be loaded just now.</p>
            <Button variant="secondary" size="sm" onClick={() => setF((p) => ({ ...p }))}>Try again</Button>
          </div>
        )}
        {state !== "error" && shown.length === 0 && (
          <div className={s.empty}>
            <p>No ranked colleges match these filters.</p>
            <Button variant="secondary" size="sm" onClick={clearAll}>Clear all filters</Button>
          </div>
        )}
      </div>

      {shown.length > 0 && (
        <div className={s.foot}>
          <p className={s.range}>Showing <b>{from}–{from + shown.length - 1}</b> of <b>{total}</b></p>
          {page === 1 && (total > per || expanded) ? (
            <button type="button" className={s.viewMore} aria-expanded={expanded} onClick={() => { setExpanded((e) => !e); setPage(1); }}>
              {expanded ? "View less" : "View more"}
              <Icon name="chevronDown" size={15} className={s.chev} />
            </button>
          ) : <span />}
          {page > 1 || page * per < total ? (
            <nav className={s.pager} aria-label="Table pages">
              <button type="button" onClick={() => setPage(page - 1)} disabled={page === 1} aria-label="Previous page"><Icon name="chevronLeft" size={15} /></button>
              <button type="button" aria-current="page" aria-label={`Page ${page}`}>{page}</button>
              <button type="button" onClick={() => setPage(page + 1)} disabled={page * per >= total} aria-label="Next page"><Icon name="chevronRight" size={15} /></button>
            </nav>
          ) : <span />}
        </div>
      )}
    </div>
  );
}

/** Reads ?stream= (sample keys like "Engineering" or API codes like "ENGINEERING") and applies it. */
function UrlStream({ streams, onStream }: { streams: RefOption[]; onStream: (code: string | undefined) => void }) {
  const raw = useSearchParams().get("stream")?.toUpperCase();
  const code = streams.find((x) => x.code === raw)?.code;
  const cb = useRef(onStream);
  cb.current = onStream;
  useEffect(() => {
    if (code) cb.current(code);
    if (!code || window.location.hash !== "#all-streams") return;
    const id = requestAnimationFrame(() => {
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      document.getElementById("all-streams")?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    });
    return () => cancelAnimationFrame(id);
  }, [code]);
  return null;
}
