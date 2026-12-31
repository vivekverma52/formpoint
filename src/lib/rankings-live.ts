/**
 * Live college rankings from autofill-service: GET /colleges/rankings (public, no auth).
 */
import "server-only";
import { cache } from "react";
import { backendFetch } from "./backend/services";
import { toRefOptions, type RefOption } from "./backend/types";
import { RANKINGS_PAGE_SIZE, hasFilters, type RankedCollege, type RankingsQuery } from "./rankings-shared";

export * from "./rankings-shared";

export interface CourseNameOption { name: string; collegeCount: number; streamCode: string | null }

interface RawPage { items?: unknown; totalCount?: unknown }

const fetchPage = async (params: URLSearchParams): Promise<{ items: RankedCollege[]; totalCount: number }> => {
  const raw = await backendFetch<RawPage>("autofill", `/colleges/rankings?${params}`, { next: { revalidate: 3600, tags: ["rankings"] } });
  const items = Array.isArray(raw?.items) ? (raw.items as RankedCollege[]) : [];
  const totalCount = typeof raw?.totalCount === "number" ? raw.totalCount : items.length;
  return { items, totalCount };
};

export type RankingsResult =
  | { ok: true; items: RankedCollege[]; hasNext: boolean; totalCount: number }
  /** "empty": the API answered but nothing matches this filter. "unavailable": it didn't answer. */
  | { ok: false; reason: "empty" | "unavailable" };

/** One page of rankings, using the API's real totalCount for accurate pagination. */
export const getRankings = cache(async (q: RankingsQuery): Promise<RankingsResult> => {
  const sp = new URLSearchParams();
  if (q.stream) sp.set("stream", q.stream);
  if (q.stateCode) sp.set("stateCode", q.stateCode);
  if (q.ownership) sp.set("ownership", q.ownership);
  if (q.institutionType) sp.set("institutionType", q.institutionType);
  if (q.course) sp.set("course", q.course);
  if (q.q) sp.set("search", q.q);
  if (q.minFeesPerYearPaise) sp.set("minFeesPerYearPaise", String(q.minFeesPerYearPaise));
  if (q.maxFeesPerYearPaise) sp.set("maxFeesPerYearPaise", String(q.maxFeesPerYearPaise));
  sp.set("rankingBody", q.rankingBody);
  const size = q.size ?? RANKINGS_PAGE_SIZE;
  sp.set("limit", String(size));
  sp.set("offset", String((q.page - 1) * size));
  try {
    const { items, totalCount } = await fetchPage(sp);
    if (items.length > 0) return { ok: true, items, hasNext: q.page * size < totalCount, totalCount };
    if (!hasFilters(q) && q.page === 1) return { ok: false, reason: "empty" };
    return totalCount > 0 ? { ok: true, items: [], hasNext: false, totalCount } : { ok: false, reason: "empty" };
  } catch {
    return { ok: false, reason: "unavailable" };
  }
});

/** Streams for the dropdown (GET /ref/streams, cached for a day). [] if unavailable. */
export const getStreams = cache(async (): Promise<RefOption[]> => {
  try {
    return toRefOptions(await backendFetch<unknown>("autofill", "/ref/streams", { next: { revalidate: 86400, tags: ["ref:streams"] } }));
  } catch {
    return [];
  }
});

/** States for the dropdown (GET /ref/states, cached for a day). [] if unavailable. */
export const getStates = cache(async (): Promise<RefOption[]> => {
  try {
    return toRefOptions(await backendFetch<unknown>("autofill", "/ref/states", { next: { revalidate: 86400, tags: ["ref:states"] } }));
  } catch {
    return [];
  }
});

/** Rupee fee-band id -> real paise bounds for /colleges/rankings' min/maxFeesPerYearPaise. */
const FEE_BAND_PAISE: Record<string, { min?: number; max?: number }> = {
  lt1: { max: 1e5 * 100 },
  "1-2": { min: 1e5 * 100, max: 2e5 * 100 },
  "2-3": { min: 2e5 * 100, max: 3e5 * 100 },
  "3-5": { min: 3e5 * 100, max: 5e5 * 100 },
  "5p": { min: 5e5 * 100 },
};

/**
 * The /colleges listing page's filters (CollegeFilters -- city/state names, "Engineering",
 * "Government", fee bands, average-package sort) mapped onto the real rankings API's params.
 * Two filters have no real per-row bulk data to back them yet, so they're accepted but not
 * sent to the backend -- the UI keeps the control, this just doesn't silently fabricate a
 * match: `minPackage` (no bulk placement data per college) and `sort: "roi"/"package"`
 * (same reason; both fall back to rank order). `ownership: "Government"` only forwards
 * `CENTRAL_GOVT` -- the backend has no combined "any government" value, so state-government
 * colleges are under-matched by this one filter until the backend supports an OR there.
 */
export function listingQueryFromFilters(f: {
  course?: string; stream?: string; state?: string; districtId?: string; ownership?: string; fee?: string; q?: string; page: number;
}): RankingsQuery {
  const band = f.fee ? FEE_BAND_PAISE[f.fee] : undefined;
  return {
    stream: f.stream?.toUpperCase(),
    districtId: f.districtId,
    course: f.course,
    ownership: f.ownership === "Private" ? "PRIVATE" : f.ownership === "Government" ? "CENTRAL_GOVT" : undefined,
    q: f.q,
    minFeesPerYearPaise: band?.min,
    maxFeesPerYearPaise: band?.max,
    rankingBody: "NIRF",
    page: f.page,
    size: 20,
  };
}

/** Real /colleges listing search -- replaces the old fake COLLEGES array filter in lib/api.ts. */
export const searchCollegesLive = cache(async (f: {
  course?: string; stream?: string; state?: string; districtId?: string; ownership?: string; fee?: string; q?: string; page: number;
}): Promise<{ items: RankedCollege[]; total: number; page: number; pageSize: number }> => {
  const q = listingQueryFromFilters(f);
  const sp = new URLSearchParams();
  if (q.stream) sp.set("stream", q.stream);
  if (q.districtId) sp.set("districtId", q.districtId);
  if (q.ownership) sp.set("ownership", q.ownership);
  if (q.course) sp.set("course", q.course);
  if (q.q) sp.set("search", q.q);
  if (q.minFeesPerYearPaise) sp.set("minFeesPerYearPaise", String(q.minFeesPerYearPaise));
  if (q.maxFeesPerYearPaise) sp.set("maxFeesPerYearPaise", String(q.maxFeesPerYearPaise));
  sp.set("rankingBody", q.rankingBody);
  sp.set("limit", String(q.size));
  sp.set("offset", String((q.page - 1) * q.size!));
  try {
    const { items, totalCount } = await fetchPage(sp);
    return { items, total: totalCount, page: f.page, pageSize: q.size! };
  } catch {
    return { items: [], total: 0, page: f.page, pageSize: q.size! };
  }
});

/**
 * Real per-stream institution counts (GET /colleges/stream-counts), built from an NMC
 * regulator fact plus a name-keyword heuristic (see the backend's V42 migration comment for
 * the honest confidence caveat) -- not the old hardcoded placeholder numbers. {} if unavailable.
 */
export const getStreamCounts = cache(async (): Promise<Record<string, number>> => {
  try {
    const rows = await backendFetch<unknown>("autofill", "/colleges/stream-counts", { next: { revalidate: 3600, tags: ["stream-counts"] } });
    const out: Record<string, number> = {};
    if (Array.isArray(rows)) {
      for (const r of rows as { streamCode?: unknown; count?: unknown }[]) {
        const code = String(r?.streamCode ?? "");
        if (code) out[code] = Number(r?.count ?? 0);
      }
    }
    return out;
  } catch {
    return {};
  }
});

/** Real distinct course names actually in use (GET /ref/course-names), not a static guess list. [] if unavailable. */
export const getCourseNames = cache(async (): Promise<CourseNameOption[]> => {
  try {
    const rows = await backendFetch<unknown>("autofill", "/ref/course-names", { next: { revalidate: 86400, tags: ["ref:course-names"] } });
    return Array.isArray(rows)
      ? rows
          .map((r: { name?: unknown; collegeCount?: unknown; streamCode?: unknown }) => ({
            name: String(r?.name ?? ""), collegeCount: Number(r?.collegeCount ?? 0),
            streamCode: typeof r?.streamCode === "string" ? r.streamCode : null,
          }))
          .filter((o) => o.name)
      : [];
  } catch {
    return [];
  }
});
