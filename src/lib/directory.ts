/**
 * College directory: live data from autofill-service (GET /colleges, /colleges/{id}, /ref/states).
 * All 88,135 AICTE-listed institutions. Rankings/placements (content-backbone Phase 5) are also keyed
 * by this same real institution id, unlike the curated sample-data pages in src/lib/api.ts whose slugs
 * (iit-bombay etc.) don't map to a real institution anywhere.
 */
import "server-only";
import { cache } from "react";
import { ApiError, backendFetch } from "./backend/services";
import type { CollegeDetail, CollegeSearchResult, CollegeSummary, CourseDetail, DistrictOption, OfferSummary, PartnerCollegeSummary, PlacementSummary, RankingSummary, RefOption, StreamOption } from "./backend/types";

export const DIRECTORY_PAGE_SIZE = 20;
const MAX_PAGE = 250; // offset guard; the API caps limit at 100, not offset, but nobody pages this deep

/** Filter values from the URL, validated: the query string is untrusted input. */
export interface DirectoryQuery {
  q?: string; stateCode?: string; institutionType?: string; page: number;
  // Advanced filters, backed by GET /colleges/search:
  mode?: string; admissionProcess?: string; examCode?: string; maxFee?: number; category?: string;
  stream?: string; districtId?: string;
}

export const STUDY_MODES = [
  { value: "FULL_TIME", label: "Full time" }, { value: "PART_TIME", label: "Part time" },
  { value: "ONLINE", label: "Online" }, { value: "DISTANCE", label: "Distance" },
];
export const ADMISSION_PROCESSES = [
  { value: "ENTRANCE", label: "Entrance exam" }, { value: "MERIT", label: "Merit (marks)" },
  { value: "DIRECT", label: "Direct admission" }, { value: "MANAGEMENT_QUOTA", label: "Management quota" },
];
export const FEE_CEILINGS = [50000, 100000, 200000, 300000, 500000, 1000000];
export const hasAdvanced = (q: DirectoryQuery) => Boolean(q.mode || q.admissionProcess || q.examCode || q.maxFee || q.category || q.stream || q.districtId);

/** Institution types from the planned /colleges/register enum; unknown values from the API still display. */
export const INSTITUTION_TYPES: { value: string; label: string }[] = [
  { value: "UNIVERSITY", label: "University" },
  { value: "DEEMED_UNIVERSITY", label: "Deemed university" },
  { value: "COLLEGE", label: "College" },
  { value: "STANDALONE", label: "Standalone institute" },
];
const OWNERSHIP: Record<string, string> = {
  PRIVATE: "Private", PRIVATE_AIDED: "Private aided", STATE_GOVT: "State government",
  CENTRAL_GOVT: "Central government", PPP: "Public–private partnership",
};

/** "DEEMED_UNIVERSITY" → "Deemed university" for any enum-style value. */
const pretty = (v: string) => v ? v.charAt(0) + v.slice(1).toLowerCase().replace(/_/g, " ") : v;
export const typeLabel = (v: string) => INSTITUTION_TYPES.find((t) => t.value === v)?.label ?? pretty(v);
export const ownershipLabel = (v: string) => OWNERSHIP[v] ?? pretty(v);
export const isVerified = (status: string) => status?.toUpperCase() === "VERIFIED";

type Raw = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() || undefined;

export function parseDirectoryQuery(sp: Raw): DirectoryQuery {
  const type = one(sp.type);
  return {
    q: one(sp.q)?.slice(0, 80),
    stateCode: one(sp.state)?.slice(0, 10).toUpperCase(),
    institutionType: type && /^[A-Z_]{2,40}$/.test(type) ? type : undefined,
    page: Math.min(MAX_PAGE, Math.max(1, Number(one(sp.page)) || 1)),
    mode: STUDY_MODES.some((m) => m.value === one(sp.mode)) ? one(sp.mode) : undefined,
    admissionProcess: ADMISSION_PROCESSES.some((m) => m.value === one(sp.admission)) ? one(sp.admission) : undefined,
    examCode: /^[A-Z0-9_]{2,40}$/.test(one(sp.exam) ?? "") ? one(sp.exam) : undefined,
    maxFee: FEE_CEILINGS.includes(Number(one(sp.maxFee))) ? Number(one(sp.maxFee)) : undefined,
    category: /^[A-Z0-9_-]{1,20}$/.test(one(sp.category) ?? "") ? one(sp.category) : undefined,
    stream: /^[A-Z0-9_-]{1,20}$/.test(one(sp.stream) ?? "") ? one(sp.stream) : undefined,
    districtId: /^[0-9a-fA-F-]{36}$/.test(one(sp.districtId) ?? "") ? one(sp.districtId) : undefined,
  };
}

/** URL for a directory listing state (page 1 and empty filters omitted). */
export function directoryHref(q: Partial<DirectoryQuery>) {
  const sp = new URLSearchParams();
  if (q.q) sp.set("q", q.q);
  if (q.stateCode) sp.set("state", q.stateCode);
  if (q.institutionType) sp.set("type", q.institutionType);
  if (q.mode) sp.set("mode", q.mode);
  if (q.admissionProcess) sp.set("admission", q.admissionProcess);
  if (q.examCode) sp.set("exam", q.examCode);
  if (q.maxFee) sp.set("maxFee", String(q.maxFee));
  if (q.category) sp.set("category", q.category);
  if (q.stream) sp.set("stream", q.stream);
  if (q.districtId) sp.set("districtId", q.districtId);
  if (q.page && q.page > 1) sp.set("page", String(q.page));
  const s = sp.toString();
  return `/directory${s ? `?${s}` : ""}`;
}

/** Canonical college URL: id for the API lookup, slug for people and search engines. */
export const directoryCollegeHref = (c: Pick<CollegeSummary, "id" | "slug">) =>
  `/directory/${encodeURIComponent(c.id)}${c.slug ? `/${encodeURIComponent(c.slug)}` : ""}`;

/** GET /colleges/partners -- public, no auth. The real "is_partner college with a live coupon" rail; empty, never thrown, if autofill-service is unreachable. */
export const getPartnerColleges = cache(async (limit = 20): Promise<PartnerCollegeSummary[]> => {
  try {
    const rows = await backendFetch<PartnerCollegeSummary[]>("autofill", `/colleges/partners?limit=${limit}`, { next: { revalidate: 900, tags: ["colleges:partners"] } });
    return Array.isArray(rows) ? rows : [];
  } catch {
    return [];
  }
});

export type DirectoryResult =
  | { ok: true; items: CollegeSearchResult[]; hasNext: boolean; advanced: "applied" | "unavailable" | "unused" }
  | { ok: false; reason: "unavailable" };

const basicParams = (q: DirectoryQuery) => {
  const sp = new URLSearchParams();
  if (q.q) sp.set("q", q.q);
  if (q.stateCode) sp.set("stateCode", q.stateCode);
  if (q.institutionType) sp.set("institutionType", q.institutionType);
  sp.set("limit", String(DIRECTORY_PAGE_SIZE + 1));
  sp.set("offset", String((q.page - 1) * DIRECTORY_PAGE_SIZE));
  return sp;
};
const fetchList = (path: string) => backendFetch<CollegeSearchResult[]>("autofill", path, { next: { revalidate: 3600, tags: ["directory"] } });
const page = (rows: unknown) => {
  const list = Array.isArray(rows) ? (rows as CollegeSearchResult[]) : [];
  return { items: list.slice(0, DIRECTORY_PAGE_SIZE), hasNext: list.length > DIRECTORY_PAGE_SIZE };
};

/**
 * One page of results. Advanced filters use the planned GET /colleges/search; until that endpoint exists
 * (or while college.course is empty) we fall back to the live GET /colleges with the basic filters and say so.
 * The API returns a plain array with no total, so we ask for one extra row to know if a next page exists.
 */
export const searchDirectory = cache(async (q: DirectoryQuery): Promise<DirectoryResult> => {
  if (hasAdvanced(q)) {
    const sp = basicParams(q);
    if (q.mode) sp.set("mode", q.mode);
    if (q.admissionProcess) sp.set("admissionProcess", q.admissionProcess);
    if (q.examCode) sp.set("examCode", q.examCode);
    if (q.maxFee) sp.set("maxTuitionPaise", String(q.maxFee * 100));
    if (q.category) sp.set("category", q.category);
    if (q.stream) sp.set("stream", q.stream);
    if (q.districtId) sp.set("districtId", q.districtId);
    try {
      return { ok: true, ...page(await fetchList(`/colleges/search?${sp}`)), advanced: "applied" };
    } catch { /* planned endpoint not live yet: fall through to the basic search */ }
  }
  try {
    return { ok: true, ...page(await fetchList(`/colleges?${basicParams(q)}`)), advanced: hasAdvanced(q) ? "unavailable" : "unused" };
  } catch {
    return { ok: false, reason: "unavailable" };
  }
});

/** One college, or null if it doesn't exist. Throws only when the service is unreachable. */
export const getDirectoryCollege = cache(async (id: string): Promise<CollegeDetail | null> => {
  try {
    return await backendFetch<CollegeDetail>("autofill", `/colleges/${encodeURIComponent(id)}`, { next: { revalidate: 86400, tags: [`directory:${id}`] } });
  } catch (e) {
    if (e instanceof ApiError && (e.status === 404 || e.status === 400)) return null;
    throw e;
  }
});

/** States for the filter (reference data, cached for a day). Empty if unavailable: the filter just hides. */
export const getStates = cache(async (): Promise<RefOption[]> => {
  try {
    const rows = await backendFetch<RefOption[]>("autofill", "/ref/states", { next: { revalidate: 86400, tags: ["ref:states"] } });
    return Array.isArray(rows) ? [...rows].sort((a, b) => a.name.localeCompare(b.name)) : [];
  } catch {
    return [];
  }
});

<<<<<<< HEAD
/** A college's courses and fees for its public page (GET /colleges/{id}/courses/public). [] on failure. */
export const getCollegeCourses = cache(async (id: string): Promise<CourseDetail[]> => {
  try {
    const rows = await backendFetch<CourseDetail[]>("autofill", `/colleges/${encodeURIComponent(id)}/courses/public`, { next: { revalidate: 600, tags: [`college:${id}`] } });
=======
/** Real ref.stream rows, nav/filter-facing. */
export const getStreams = cache(async (): Promise<StreamOption[]> => {
  try {
    const rows = await backendFetch<StreamOption[]>("autofill", "/ref/streams", { next: { revalidate: 86400, tags: ["ref:streams"] } });
>>>>>>> 3029c3b7f3a9d37ea824f5ae11a014ce0ab35d0b
    return Array.isArray(rows) ? rows : [];
  } catch {
    return [];
  }
});

<<<<<<< HEAD
/** Active public discount banners (GET /colleges/{id}/offers/public). [] on failure. */
export const getCollegeOffers = cache(async (id: string): Promise<OfferSummary[]> => {
  try {
    const rows = await backendFetch<OfferSummary[]>("autofill", `/colleges/${encodeURIComponent(id)}/offers/public`, { next: { revalidate: 600, tags: [`college:${id}`] } });
=======
/** Real districts with at least one published institution, ordered by institution count. */
export const getDistricts = cache(async (): Promise<DistrictOption[]> => {
  try {
    const rows = await backendFetch<DistrictOption[]>("autofill", "/ref/districts/summary", { next: { revalidate: 86400, tags: ["ref:districts"] } });
    return Array.isArray(rows) ? rows : [];
  } catch {
    return [];
  }
});

/** Planned GET /colleges/{id}/courses. Empty until it exists and colleges add courses: the page then hides the section. */
/** GET /colleges/{id}/courses/public -- the real public endpoint (CollegeController#publicCourses), distinct from CollegeAdminController's COLLEGE_ADMIN-only /colleges/{id}/courses of the same name. */
export const getCollegeCourses = cache(async (id: string): Promise<CourseDetail[]> => {
  try {
    const rows = await backendFetch<CourseDetail[]>("autofill", `/colleges/${encodeURIComponent(id)}/courses/public`, { next: { revalidate: 3600, tags: [`directory:${id}`] } });
    return Array.isArray(rows) ? rows : [];
  } catch {
    return [];
  }
});

/** GET /colleges/{id}/offers/public -- the public discount-banner endpoint (CollegeController#publicOffers). */
export const getCollegeOffers = cache(async (id: string): Promise<OfferSummary[]> => {
  try {
    const rows = await backendFetch<OfferSummary[]>("autofill", `/colleges/${encodeURIComponent(id)}/offers/public`, { next: { revalidate: 3600, tags: [`directory:${id}`] } });
    return Array.isArray(rows) ? rows : [];
  } catch {
    return [];
  }
});

/** GET /colleges/{id}/rankings (content-backbone Phase 5, NAAC/NBA/NIRF). Empty until the institution has a recorded rank, or isn't published yet. */
export const getCollegeRankings = cache(async (id: string): Promise<RankingSummary[]> => {
  try {
    const rows = await backendFetch<RankingSummary[]>("autofill", `/colleges/${encodeURIComponent(id)}/rankings`, { next: { revalidate: 3600, tags: [`directory:${id}`] } });
    return Array.isArray(rows) ? rows : [];
  } catch {
    return [];
  }
});

/** GET /colleges/{id}/placements (content-backbone Phase 5, from the mandatory-disclosure PDF extractor). Empty until one's been extracted. */
export const getCollegePlacements = cache(async (id: string): Promise<PlacementSummary[]> => {
  try {
    const rows = await backendFetch<PlacementSummary[]>("autofill", `/colleges/${encodeURIComponent(id)}/placements`, { next: { revalidate: 3600, tags: [`directory:${id}`] } });
>>>>>>> 3029c3b7f3a9d37ea824f5ae11a014ce0ab35d0b
    return Array.isArray(rows) ? rows : [];
  } catch {
    return [];
  }
});

/* ---------- Rankings and placements (public: GET /colleges/{id}/rankings, /placements) ----------
 * ASSUMED SHAPES: the Microservices Reference names the endpoints ("NAAC/NBA/NIRF rank history",
 * "placement stats") but not their fields; the readers below accept the likely names. Salary fields ending
 * in "Paise" are paise (the platform rule); a plain salary number is taken as rupees, as AICTE disclosures
 * report it. Confirm both against the DTOs. */

export interface RankingEntry {
  agency: string;
  /** e.g. "Engineering", "Overall", "University". */
  category: string | null;
  year: number | null;
  /** "#12" for a rank, or the grade itself (NAAC "A++", NBA "Accredited"). */
  result: string;
}

export interface PlacementRow {
  year: string | null;
  programme: string | null;
  placed: number | null;
  total: number | null;
  /** Rupees. */
  median: number | null;
  highest: number | null;
  higherStudies: number | null;
}

type Json = Record<string, unknown>;
const txt = (...v: unknown[]) => { for (const x of v) if (typeof x === "string" && x.trim()) return x.trim(); return null; };
const int = (...v: unknown[]) => { for (const x of v) { const n = typeof x === "string" ? Number(x) : x; if (typeof n === "number" && Number.isFinite(n) && n >= 0) return n; } return null; };
const rowsOf = (raw: unknown): Json[] => {
  const list = Array.isArray(raw) ? raw : raw && typeof raw === "object" ? ((raw as Json).items ?? (raw as Json).content ?? (raw as Json).rankings ?? (raw as Json).placements) : null;
  return Array.isArray(list) ? list.filter((r): r is Json => Boolean(r) && typeof r === "object") : [];
};
const rupeesOf = (r: Json, base: string) => {
  const paise = int(r[`${base}Paise`], r[`${base}SalaryPaise`]);
  return paise !== null ? paise / 100 : int(r[base], r[`${base}Salary`], r[`${base}Package`]);
};

export function readRankings(raw: unknown): RankingEntry[] {
  return rowsOf(raw).flatMap((r) => {
    const agency = txt(r.agency, r.rankingBody, r.body, r.source, r.framework);
    const rank = int(r.rank, r.rankValue, r.position);
    const grade = txt(r.grade, r.band, r.status, r.accreditationStatus, r.score);
    if (!agency || (rank === null && !grade)) return [];
    return [{
      agency: agency.toUpperCase(),
      category: txt(r.category, r.discipline, r.rankingCategory, r.programme, r.stream),
      year: int(r.year, r.rankingYear, r.cycleYear),
      result: rank !== null ? `#${rank}` : grade!,
    }];
  }).sort((a, b) => a.agency.localeCompare(b.agency) || (b.year ?? 0) - (a.year ?? 0));
}

export function readPlacements(raw: unknown): PlacementRow[] {
  return rowsOf(raw).map((r) => ({
    year: txt(r.academicYear, r.year, r.batch) ?? (int(r.year) !== null ? String(int(r.year)) : null),
    programme: txt(r.programme, r.program, r.course, r.courseName, r.level, r.programLevel),
    placed: int(r.placed, r.studentsPlaced, r.placedCount, r.noPlaced),
    total: int(r.total, r.graduating, r.studentsGraduated, r.eligible, r.totalStudents, r.graduatedCount),
    median: rupeesOf(r, "median"),
    highest: rupeesOf(r, "highest"),
    higherStudies: int(r.higherStudies, r.studentsHigherStudies, r.higherStudiesCount),
  })).filter((p) => p.placed !== null || p.median !== null || p.highest !== null)
    .sort((a, b) => (b.year ?? "").localeCompare(a.year ?? ""));
}

/** Empty when the college has none (or the endpoint is unreachable): the page then leaves the section out. */
export const getCollegeRankings = cache(async (id: string): Promise<RankingEntry[]> => {
  try {
    return readRankings(await backendFetch<unknown>("autofill", `/colleges/${encodeURIComponent(id)}/rankings`, { next: { revalidate: 86400, tags: [`directory:${id}`] } }));
  } catch {
    return [];
  }
});

export const getCollegePlacements = cache(async (id: string): Promise<PlacementRow[]> => {
  try {
    return readPlacements(await backendFetch<unknown>("autofill", `/colleges/${encodeURIComponent(id)}/placements`, { next: { revalidate: 86400, tags: [`directory:${id}`] } }));
  } catch {
    return [];
  }
});
