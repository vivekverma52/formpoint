import "server-only";
import { cache } from "react";
import { backendFetch } from "./backend/services";
import type { CollegeSearchResult } from "./backend/types";
import { matchScore, parseCollegeQuery, shortCollegeName, tidyCase } from "./college-names";

/** One college the compare search can offer. `label` is the short name students use ("IIT Bombay"). */
export interface ComparePick { id: string; name: string; label: string; place: string; ranked?: boolean }

type RankedRow = { id: string; slug: string; name: string; stateName?: string | null; districtName?: string | null };
type PoolRow = ComparePick & { slug: string; streams: string[]; order: number };

const STREAMS = ["ENGINEERING", "MANAGEMENT", "MEDICAL", "LAW"] as const;

/**
 * The well-known colleges: everything in the live NIRF-backed rankings for the main streams (about 300 colleges).
 * Searched first, so "iit bombay" finds IIT Bombay before 88,000 alphabetical directory rows. Cached for a day.
 */
export const getRankedPool = cache(async (): Promise<PoolRow[]> => {
  const lists = await Promise.all(STREAMS.map(async (stream) => {
    try {
      const res = await backendFetch<{ items?: RankedRow[] } | RankedRow[]>("autofill", `/colleges/rankings?stream=${stream}&limit=300`, { next: { revalidate: 86400, tags: [`rankings:${stream}`] } });
      return { stream, rows: Array.isArray(res) ? res : res.items ?? [] };
    } catch {
      return { stream, rows: [] as RankedRow[] };
    }
  }));
  const byId = new Map<string, PoolRow>();
  for (const { stream, rows } of lists) {
    rows.forEach((r, order) => {
      const hit = byId.get(r.id);
      if (hit) { if (!hit.streams.includes(stream)) hit.streams.push(stream); hit.order = Math.min(hit.order, order); return; }
      byId.set(r.id, {
        id: r.id, slug: r.slug, name: tidyCase(r.name), label: shortCollegeName(r.name),
        place: [r.districtName && tidyCase(r.districtName), r.stateName].filter(Boolean).join(", "), ranked: true, streams: [stream], order,
      });
    });
  }
  return [...byId.values()];
});

/** Search: ranked colleges first, then the full directory, de-duplicated, best matches first. */
export async function searchComparePicks(q: string, limit = 8): Promise<{ ok: boolean; items: ComparePick[] }> {
  const parsed = parseCollegeQuery(q);
  if (!parsed.words.length) return { ok: true, items: [] };
  const pool = await getRankedPool();
  const fromPool = pool
    .map((c) => ({ c, score: matchScore(parsed, `${c.name} ${c.label} ${c.place}`, c.name, c.label) }))
    .filter((x): x is { c: PoolRow; score: number } => x.score !== null)
    .sort((a, b) => b.score - a.score + (a.c.order - b.c.order) / 20)
    .map((x) => strip(x.c));

  let ok = true;
  let fromDirectory: ComparePick[] = [];
  if (fromPool.length < limit && parsed.backend.length >= 2) {
    try {
      const rows = await backendFetch<CollegeSearchResult[]>("autofill", `/colleges?${new URLSearchParams({ q: parsed.backend, limit: "60", offset: "0" })}`, { next: { revalidate: 3600, tags: ["directory"] } });
      fromDirectory = (Array.isArray(rows) ? rows : [])
        .map((r) => ({ r, score: matchScore(parsed, `${r.name} ${r.districtName ?? ""} ${r.stateName ?? ""}`, r.name, shortCollegeName(r.name)) }))
        .filter((x): x is { r: CollegeSearchResult; score: number } => x.score !== null)
        .sort((a, b) => b.score - a.score)
        .map(({ r }) => ({
          id: r.id, name: tidyCase(r.name), label: shortCollegeName(r.name),
          place: [r.districtName && tidyCase(r.districtName), r.stateName].filter(Boolean).join(", "),
        }));
    } catch {
      ok = fromPool.length > 0;
    }
  }
  const seen = new Set<string>();
  const items = [...fromPool, ...fromDirectory].filter((c) => {
    const keys = [c.id, `${c.label.toLowerCase()}|${c.place.toLowerCase()}`];
    if (keys.some((k) => seen.has(k))) return false;
    keys.forEach((k) => seen.add(k));
    return true;
  }).slice(0, limit);
  return { ok, items };
}

const strip = ({ id, name, label, place, ranked }: PoolRow): ComparePick => ({ id, name, label, place, ranked });

/** Shown when a slot's search box is focused and empty: colleges students compare most. */
const POPULAR_PICKS = [
  "indian-institute-of-technology-bombay", "indian-institute-of-technology-delhi", "indian-institute-of-technology-madras",
  "indian-institute-of-management-ahmedabad", "indian-institute-of-management-bangalore", "all-india-institute-of-medical-sciences-new-delhi",
  "national-law-school-of-india-university", "birla-institute-of-technology-and-science-bits-pilani",
];

/** One-click comparisons for the empty page, one or two per stream. */
const POPULAR_PAIRS: { stream: string; a: string; b: string }[] = [
  { stream: "Engineering", a: "indian-institute-of-technology-bombay", b: "indian-institute-of-technology-delhi" },
  { stream: "Management", a: "indian-institute-of-management-ahmedabad", b: "indian-institute-of-management-bangalore" },
  { stream: "Medical", a: "all-india-institute-of-medical-sciences-new-delhi", b: "christian-medical-college-vellore" },
  { stream: "Law", a: "national-law-school-of-india-university", b: "nalsar-university-of-law" },
  { stream: "Engineering", a: "national-institute-of-technology-karnataka", b: "national-institute-of-technology-calicut" },
  { stream: "Engineering", a: "birla-institute-of-technology-and-science-bits-pilani", b: "delhi-technological-university" },
];

export interface PopularPair { stream: string; a: ComparePick; b: ComparePick }

export async function getCompareSuggestions(): Promise<{ picks: (ComparePick & { streams: string[] })[]; pairs: PopularPair[]; pool: PoolRow[] }> {
  const pool = await getRankedPool();
  const bySlug = new Map(pool.map((c) => [c.slug, c]));
  const picks = POPULAR_PICKS.map((slug) => bySlug.get(slug)).filter((c): c is PoolRow => Boolean(c)).map((c) => ({ ...strip(c), streams: c.streams }));
  const pairs = POPULAR_PAIRS.flatMap(({ stream, a, b }) => {
    const ca = bySlug.get(a), cb = bySlug.get(b);
    return ca && cb ? [{ stream, a: strip(ca), b: strip(cb) }] : [];
  });
  return { picks, pairs, pool };
}
