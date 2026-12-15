/**
 * Live college rankings from autofill-service: GET /colleges/rankings (public, no auth).
 */
import "server-only";
import { cache } from "react";
import { backendFetch } from "./backend/services";
import { toRefOptions, type RefOption } from "./backend/types";
import { RANKINGS_PAGE_SIZE, hasFilters, type RankedCollege, type RankingsQuery } from "./rankings-shared";

export * from "./rankings-shared";

const fetchRows = (params: URLSearchParams) =>
  backendFetch<unknown>("autofill", `/colleges/rankings?${params}`, { next: { revalidate: 3600, tags: ["rankings"] } })
    .then((rows) => (Array.isArray(rows) ? (rows as RankedCollege[]) : []));

export type RankingsResult =
  | { ok: true; items: RankedCollege[]; hasNext: boolean }
  /** "empty": the API answered but has no ranking data at all yet. "unavailable": it didn't answer. */
  | { ok: false; reason: "empty" | "unavailable" };

/**
 * One page of rankings. The API returns a plain array with no total, so we ask for one extra row
 * to know whether there's a next page. When a filtered view is empty we check whether the API has
 * any rankings at all, so the page can tell "nothing matches" apart from "no data loaded yet".
 */
export const getRankings = cache(async (q: RankingsQuery): Promise<RankingsResult> => {
  const sp = new URLSearchParams();
  if (q.stream) sp.set("stream", q.stream);
  if (q.stateCode) sp.set("stateCode", q.stateCode);
  if (q.ownership) sp.set("ownership", q.ownership);
  if (q.institutionType) sp.set("institutionType", q.institutionType);
  if (q.course) sp.set("course", q.course);
  sp.set("rankingBody", q.rankingBody);
  const size = q.size ?? RANKINGS_PAGE_SIZE;
  sp.set("limit", String(size + 1));
  sp.set("offset", String((q.page - 1) * size));
  try {
    const rows = await fetchRows(sp);
    if (rows.length > 0) return { ok: true, items: rows.slice(0, size), hasNext: rows.length > size };
    if (!hasFilters(q) && q.page === 1) return { ok: false, reason: "empty" };
    const any = await fetchRows(new URLSearchParams({ limit: "1" }));
    return any.length > 0 ? { ok: true, items: [], hasNext: false } : { ok: false, reason: "empty" };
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

