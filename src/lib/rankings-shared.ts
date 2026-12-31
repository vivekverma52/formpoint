/**
 * College rankings (GET /colleges/rankings): types, filter options and URL handling shared by the
 * server loader (rankings-live.ts) and the home rankings table in the browser.
 */
export const RANKINGS_PAGE_SIZE = 50;
const MAX_PAGE = 100;

/** One row of GET /colleges/rankings. */
export interface RankedCollege {
  id: string;
  slug: string;
  name: string;
  city: string | null;
  stateCode: string | null;
  stateName: string | null;
  institutionType: string | null;
  ownership: string | null;
  /** Every agency's rank or grade for this college, e.g. { NIRF: "1", INDIA_TODAY: "1", NAAC: "A++" }. */
  ranks: Record<string, string>;
  rankingBody: string;
  rank: number | null;
  totalRanked: number | null;
  feesPerYearPaise: number | null;
  /** Real average from college.review, null if the college has no reviews yet -- never fabricated. */
  averageRating: number | null;
  reviewCount: number;
}

export interface RankingsQuery {
  stream?: string;
  stateCode?: string;
  /** ref.district.id -- see CollegeFilters.districtId's own comment for why this isn't cityId. */
  districtId?: string;
  ownership?: string;
  institutionType?: string;
  course?: string;
  rankingBody: string;
  /** Free-text search over name/city. */
  q?: string;
  minFeesPerYearPaise?: number;
  maxFeesPerYearPaise?: number;
  page: number;
  /** Rows per page (default RANKINGS_PAGE_SIZE). */
  size?: number;
}

/** Agencies the "Rank" column can follow. Unknown agencies returned in `ranks` still get a column. */
export const RANKING_BODIES = [
  { value: "NIRF", label: "NIRF" },
  { value: "INDIA_TODAY", label: "India Today" },
  { value: "NAAC", label: "NAAC" },
];
export const OWNERSHIPS = [
  { value: "CENTRAL_GOVT", label: "Central government" },
  { value: "STATE_GOVT", label: "State government" },
  { value: "PRIVATE", label: "Private" },
  { value: "PRIVATE_AIDED", label: "Private aided" },
  { value: "PPP", label: "Public–private partnership" },
];
export const INSTITUTION_KINDS = [
  { value: "UNIVERSITY", label: "University" },
  { value: "COLLEGE", label: "College" },
];

const pretty = (v: string) => v.charAt(0) + v.slice(1).toLowerCase().replace(/_/g, " ");
export const bodyLabel = (v: string) => RANKING_BODIES.find((b) => b.value === v)?.label ?? pretty(v);
export const ownershipName = (v: string) => OWNERSHIPS.find((o) => o.value === v)?.label ?? pretty(v);
export const kindName = (v: string) => INSTITUTION_KINDS.find((o) => o.value === v)?.label ?? pretty(v);

type Raw = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() || undefined;
const enumish = (v?: string) => (v && /^[A-Za-z_]{2,40}$/.test(v) ? v.toUpperCase() : undefined);

/** Validated filters from the URL (the query string is untrusted input). */
const money = (v?: string) => {
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? Math.round(n) : undefined;
};

export function parseRankingsQuery(sp: Raw): RankingsQuery {
  const state = one(sp.state);
  return {
    stream: enumish(one(sp.stream)),
    stateCode: state && /^[A-Za-z]{2,3}$/.test(state) ? state.toUpperCase() : undefined,
    ownership: enumish(one(sp.ownership)),
    institutionType: enumish(one(sp.type)),
    course: one(sp.course)?.slice(0, 60),
    rankingBody: enumish(one(sp.body)) ?? "NIRF",
    q: one(sp.q)?.slice(0, 80),
    minFeesPerYearPaise: money(one(sp.minFees)),
    maxFeesPerYearPaise: money(one(sp.maxFees)),
    page: Math.min(MAX_PAGE, Math.max(1, Number(one(sp.page)) || 1)),
    size: [5, 10, 20, 50].includes(Number(one(sp.size))) ? Number(one(sp.size)) : undefined,
  };
}

export const hasFilters = (q: RankingsQuery) =>
  Boolean(q.stream || q.stateCode || q.ownership || q.institutionType || q.course || q.rankingBody !== "NIRF" || q.q || q.minFeesPerYearPaise || q.maxFeesPerYearPaise);

/** Query string for a rankings view (defaults and page 1 left out), as read by parseRankingsQuery. */
export function rankingsSearch(q: Partial<RankingsQuery>) {
  const sp = new URLSearchParams();
  if (q.stream) sp.set("stream", q.stream);
  if (q.stateCode) sp.set("state", q.stateCode);
  if (q.ownership) sp.set("ownership", q.ownership);
  if (q.institutionType) sp.set("type", q.institutionType);
  if (q.course) sp.set("course", q.course);
  if (q.rankingBody && q.rankingBody !== "NIRF") sp.set("body", q.rankingBody);
  if (q.q) sp.set("q", q.q);
  if (q.minFeesPerYearPaise) sp.set("minFees", String(q.minFeesPerYearPaise));
  if (q.maxFeesPerYearPaise) sp.set("maxFees", String(q.maxFeesPerYearPaise));
  if (q.page && q.page > 1) sp.set("page", String(q.page));
  if (q.size) sp.set("size", String(q.size));
  return sp.toString();
}

/** "1" → "#1"; grades such as "A++" stay as they are. */
export const rankText = (v: string | number | null | undefined) =>
  v === null || v === undefined || v === "" ? "—" : /^\d+$/.test(String(v)) ? `#${v}` : String(v);
