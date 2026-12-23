"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { Button, Chip, Icon } from "@/components/ui";
import { Monogram } from "@/components/college/Monogram";
import type { RefOption } from "@/lib/backend/types";
import { inr } from "@/lib/format";
import type { RankingsResult } from "@/lib/rankings-live";
import {
  INSTITUTION_KINDS, OWNERSHIPS, RANKING_BODIES, bodyLabel, kindName, ownershipName, rankingsSearch,
  type RankedCollege, type RankingsQuery,
} from "@/lib/rankings-shared";
import { FilterMenu } from "./UniversityExplorer";
import s from "./UniversityExplorer.module.css";
import ar from "@/components/college/AgencyRank.module.css";

const PAGE = 5;
const PAGE_EXPANDED = 10;

/** Course is free text in the API; these are the common ones students look for. */
const COURSE_OPTIONS = [
  "Computer Science", "Electronics", "Electrical", "Mechanical", "Civil", "Chemical", "Information Technology",
  "Artificial Intelligence", "Data Science", "MBA", "MBBS", "BDS", "LLB", "B.Com", "BBA", "B.Pharm", "Nursing",
];
/** Colour tag per agency (the same marks as the sample table). */
const AGENCY_KEY: Record<string, string> = { NIRF: "nirf", INDIA_TODAY: "indiatoday", THE_WEEK: "theweek", OUTLOOK: "outlook" };

type Filters = Omit<RankingsQuery, "page" | "size">;

const initials = (name: string) => {
  const words = name.replace(/[^\p{L}\p{N} ]/gu, " ").split(/\s+/).filter((w) => w && !/^(of|and|the|for)$/i.test(w));
  return words.length > 1 ? words.slice(0, 3).map((w) => w[0]).join("").toUpperCase() : (words[0] ?? "?").slice(0, 3).toUpperCase();
};
const href = (c: RankedCollege) => `/directory/${encodeURIComponent(c.id)}${c.slug ? `/${encodeURIComponent(c.slug)}` : ""}`;

/**
 * Home "Top universities" table on live data: GET /colleges/rankings through /api/rankings.
 * Filtering and paging happen on the server (the API has no total, so paging is previous / next).
 * Shown instead of the sample-data UniversityExplorer once the API has rankings.
 */
export function LiveRankingsExplorer({ initial, initialHasNext, streams, states }: { initial: RankedCollege[]; initialHasNext: boolean; streams: RefOption[]; states: RefOption[] }) {
  const [f, setF] = useState<Filters>({ rankingBody: "NIRF" });
  const [page, setPage] = useState(1);
  const [expanded, setExpanded] = useState(false);
  const [rows, setRows] = useState<RankedCollege[]>(initial);
  const [hasNext, setHasNext] = useState(initialHasNext);
  const [state, setState] = useState<"idle" | "loading" | "error">("idle");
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
        if (r.ok) { setRows(r.items); setHasNext(r.hasNext); setState("idle"); }
        else if (r.reason === "empty") { setRows([]); setHasNext(false); setState("idle"); }
        else setState("error");
      })
      .catch((e: unknown) => { if ((e as Error).name !== "AbortError") setState("error"); });
    return () => ctrl.abort();
  }, [f, page, per]);

  const set = (patch: Partial<Filters>) => { setF((p) => ({ ...p, ...patch })); setPage(1); };
  const clearAll = () => { setF({ rankingBody: "NIRF" }); setPage(1); };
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

  const shown = rows.slice(0, per);
  const from = (page - 1) * per + 1;

  return (
    <div id="all-streams" className={s.explorer}>
      <Suspense fallback={null}><UrlStream streams={streams} onStream={applyUrlStream} /></Suspense>
      <div className={s.top}>
        <div className={s.title} data-stream={streamName?.toLowerCase()}>
          <h3 key={f.stream ?? "all"}>{streamName ?? "All streams"}</h3>
          <p aria-live="polite">Ranked by <b>{bodyLabel(f.rankingBody)}</b></p>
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
          options={COURSE_OPTIONS.map((c) => ({ value: c, label: c }))} />
        <FilterMenu label="Ownership" icon="building" value={f.ownership} onChange={(v) => set({ ownership: v })} options={OWNERSHIPS} />
        <FilterMenu label="Type" icon="cap" value={f.institutionType} onChange={(v) => set({ institutionType: v })} options={INSTITUTION_KINDS} />
      </div>

      {active.length > 0 && (
        <div className={s.active}>
          {active.map((a) => <Chip key={a.key} removable onClick={() => set(a.clear)} aria-label={`Remove filter ${a.label}`}>{a.label}</Chip>)}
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
              <th scope="col" className={s.right}>View</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((c) => {
              const rank = c.rank ?? (Number(c.ranks?.[f.rankingBody]) || null);
              return (
                <tr key={c.id}>
                  <td><span className={s.rank} data-top={rank && rank <= 3 ? rank : undefined}>{rank ? `#${rank}` : "—"}</span></td>
                  <th scope="row">
                    <span className={s.inst}>
                      <Monogram text={initials(c.name)} size="sm" />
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
                  <td className={s.right}>
                    <Link href={href(c)} className={s.cmp} aria-label={`View ${c.name}`}>View <Icon name="arrowRight" size={14} /></Link>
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
          <p className={s.range}>Showing <b>{from}–{from + shown.length - 1}</b></p>
          {page === 1 && (hasNext || expanded) ? (
            <button type="button" className={s.viewMore} aria-expanded={expanded} onClick={() => { setExpanded((e) => !e); setPage(1); }}>
              {expanded ? "View less" : "View more"}
              <Icon name="chevronDown" size={15} className={s.chev} />
            </button>
          ) : <span />}
          {page > 1 || hasNext ? (
            <nav className={s.pager} aria-label="Table pages">
              <button type="button" onClick={() => setPage(page - 1)} disabled={page === 1} aria-label="Previous page"><Icon name="chevronLeft" size={15} /></button>
              <button type="button" aria-current="page" aria-label={`Page ${page}`}>{page}</button>
              <button type="button" onClick={() => setPage(page + 1)} disabled={!hasNext} aria-label="Next page"><Icon name="chevronRight" size={15} /></button>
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
