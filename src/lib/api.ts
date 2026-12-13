/**
 * Data access layer. Every page and component reads data through these functions only.
 *
 * Today they read the in-repo sample. To go live, replace each body with a call to the
 * NestJS API via `apiFetch`, keeping the signatures — callers don't change.
 * Cache tags let the CMS/API trigger `revalidateTag("college:iit-bombay")` on edits.
 */
import "server-only";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { cache } from "react";
import { backendFetch } from "./backend/services";
import { COLLEGES, COUPON_COLLEGES, COURSES, DEADLINES, EXAMS, NEWS, SCHOLARSHIPS, type CouponCollege } from "./data/sample";
import { FEE_BANDS } from "./filters";
import { paybackMonths, programmeFor } from "./format";
import type { College, CollegeFilters, CutoffUnit, Deadline, Exam, ExamKey, NewsItem, Paged, Scholarship } from "./types";

export const PAGE_SIZE = 20;

/** Real-API helper. Typed, tagged, time-boxed. */
export async function apiFetch<T>(path: string, init: { tags?: string[]; revalidate?: number } = {}): Promise<T> {
  const base = process.env.FORMPOINT_API_URL;
  if (!base) throw new Error("FORMPOINT_API_URL is not set");
  const res = await fetch(`${base}${path}`, {
    next: { tags: init.tags, revalidate: init.revalidate ?? 3600 },
    signal: AbortSignal.timeout(8000),
    headers: { accept: "application/json" },
  });
  if (!res.ok) throw new Error(`API ${res.status} on ${path}`);
  return (await res.json()) as T;
}

const offers = (c: College, course?: string) => !course || c.programmes.some((p) => p.course === course);
const streamsOf = (c: College) =>
  new Set(c.programmes.map((p) => COURSES.find((k) => k.key === p.course)?.stream ?? c.stream));

export const searchColleges = cache(async (f: CollegeFilters): Promise<Paged<College>> => {
  // Live: return apiFetch(`/colleges/search${toQuery(f)}`, { tags: ["colleges"] }) — backed by Typesense.
  const q = f.q?.toLowerCase();
  const band = FEE_BANDS.find((b) => b.id === f.fee);
  const list = COLLEGES.filter(
    (c) =>
      offers(c, f.course) &&
      (!f.stream || streamsOf(c).has(f.stream)) &&
      (!f.city || c.city === f.city) &&
      (!f.state || c.state === f.state) &&
      (!f.ownership || c.ownership === f.ownership) &&
      (!band || band.test(programmeFor(c, f.course).feePerYear)) &&
      (!f.minPackage || (c.averageLpa ?? 0) >= f.minPackage) &&
      (!f.minRating || c.rating >= f.minRating) &&
      (!q || [c.name, c.fullName, c.short, c.city, c.state, ...c.programmes.map((p) => p.course)].join(" ").toLowerCase().includes(q)),
  );
  const sorters: Record<CollegeFilters["sort"], (a: College, b: College) => number> = {
    rank: (a, b) => a.nirf - b.nirf,
    rating: (a, b) => b.rating - a.rating,
    package: (a, b) => (b.averageLpa ?? 0) - (a.averageLpa ?? 0),
    fee: (a, b) => programmeFor(a, f.course).feePerYear - programmeFor(b, f.course).feePerYear,
    roi: (a, b) => (paybackMonths(a, f.course) ?? 999) - (paybackMonths(b, f.course) ?? 999),
  };
  list.sort(sorters[f.sort]);
  const start = (f.page - 1) * PAGE_SIZE;
  return { items: list.slice(start, start + PAGE_SIZE), total: list.length, page: f.page, pageSize: PAGE_SIZE };
});

export const getCollege = cache(async (slug: string): Promise<College | null> => {
  // Live: return apiFetch(`/colleges/${slug}`, { tags: [`college:${slug}`] });
  return COLLEGES.find((c) => c.slug === slug) ?? null;
});

/** Full records for client tools (compare, shortlist, predictor). Live: replace with a by-slugs endpoint. */
export const getAllColleges = cache(async (): Promise<College[]> => COLLEGES);

export const getAllCollegeSlugs = cache(async () => COLLEGES.map((c) => ({ slug: c.slug, updatedAt: c.updatedAt })));

export const getTopColleges = cache(async (course: string, limit = 8) =>
  COLLEGES.filter((c) => offers(c, course)).sort((a, b) => a.nirf - b.nirf).slice(0, limit),
);

export const getNearbyColleges = cache(async (c: College, limit = 6) =>
  [...COLLEGES.filter((x) => x.slug !== c.slug && x.state === c.state), ...COLLEGES.filter((x) => x.slug !== c.slug && x.state !== c.state && x.stream === c.stream)].slice(0, limit),
);

/* ---------- Live content (autofill-service /content/*, public) ----------
 * Each loader asks the backend first and falls back to the in-repo sample when the service isn't configured
 * (e.g. on a deploy without AUTOFILL_API_URL), fails, or returns an empty list, so the site never renders blank. */

/** Public GET to autofill-service, cached for `revalidate` seconds. null on any failure. */
async function live<T>(path: string, tag: string, revalidate = 600): Promise<T | null> {
  try {
    return await backendFetch<T>("autofill", path, { next: { revalidate, tags: [tag] } });
  } catch {
    return null;
  }
}
/** Active rows of a CMS list, in their sortOrder. */
const activeSorted = <T extends { active?: boolean; sortOrder?: number }>(rows: T[] | null | undefined) =>
  (Array.isArray(rows) ? rows : []).filter((r) => r.active !== false).sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
const orSample = <T,>(liveRows: T[], sample: T[]) => (liveRows.length ? liveRows : sample);

/** Backend exam keys are codes ("JEE_MAIN"); the site keys exams by name ("JEE Main"). */
const EXAM_KEYS = new Set<string>(EXAMS.map((e) => e.key));
function examKey(code: string | null | undefined, name?: string | null): ExamKey {
  if (name && EXAM_KEYS.has(name)) return name as ExamKey;
  const byCode = EXAMS.find((e) => e.key.replace(/\s+/g, "_").toUpperCase() === code?.toUpperCase());
  return (byCode?.key ?? name ?? code ?? "") as ExamKey;
}
const collegesAccepting = (key: string) => COLLEGES.filter((c) => c.cutoff?.exam === key).length;

interface LiveHome {
  featured?: { collegeSlugs?: string[] };
  exams?: { key: string; fullName: string; conductedBy: string; examDate: string | null; unit?: string; active?: boolean; sortOrder?: number }[];
  deadlines?: { title: string; byText: string; deadlineDate: string | null; exam: string; active?: boolean; sortOrder?: number }[];
  scholarships?: { name: string; byText: string; amount: string; per: string; eligibility: string; active?: boolean; sortOrder?: number }[];
}
interface LiveNews { slug: string; category?: string | null; title: string; body?: string | null; live?: boolean; publishedAt?: string | null; createdAt?: string | null }

const toNewsItem = (n: LiveNews): NewsItem => ({
  slug: n.slug, title: n.title, category: n.category || "News", live: Boolean(n.live),
  date: (n.publishedAt ?? n.createdAt ?? new Date().toISOString()).slice(0, 10),
});

export const getHome = cache(async () => {
  const [h, newsRows] = await Promise.all([
    live<LiveHome>("/content/home", "content:home"),
    live<LiveNews[]>("/content/news?limit=12", "content:news"),
  ]);
  const featuredSlugs = h?.featured?.collegeSlugs?.length
    ? h.featured.collegeSlugs
    : ["iit-madras", "iit-bombay", "iit-delhi", "iim-ahmedabad", "aiims-delhi", "nlsiu", "bits-pilani", "iiit-hyderabad"];
  const exams: Exam[] = activeSorted(h?.exams)
    .filter((e) => e.examDate)
    .map((e) => {
      const key = examKey(e.key, e.fullName);
      return { key, fullName: e.fullName, conductedBy: e.conductedBy, date: e.examDate!, unit: (e.unit as CutoffUnit) || "pct", acceptedBy: collegesAccepting(key) };
    });
  const deadlines: Deadline[] = activeSorted(h?.deadlines)
    .filter((d) => d.deadlineDate)
    .map((d) => ({ title: d.title, by: d.byText, date: d.deadlineDate!, exam: examKey(d.exam) }));
  const scholarships: Scholarship[] = activeSorted(h?.scholarships)
    .map((x) => ({ name: x.name, by: x.byText, amount: x.amount, per: x.per, eligibility: x.eligibility }));
  const news = (Array.isArray(newsRows) ? newsRows : []).filter((n) => n?.slug && n.title).map(toNewsItem);
  return {
    featured: featuredSlugs.map((s) => COLLEGES.find((c) => c.slug === s)).filter((c): c is College => Boolean(c)),
    exams: orSample(exams, [...EXAMS].sort((a, b) => a.date.localeCompare(b.date))),
    deadlines: orSample(deadlines, DEADLINES),
    news: orSample(news, NEWS),
    scholarships: orSample(scholarships, SCHOLARSHIPS),
  };
});

/** One news article (GET /content/news/{slug}); falls back to the sample headline (no body). */
export const getNewsArticle = cache(async (slug: string): Promise<(NewsItem & { body: string | null }) | null> => {
  const n = await live<LiveNews>(`/content/news/${encodeURIComponent(slug)}`, `news:${slug}`);
  if (n?.slug && n.title) return { ...toNewsItem(n), body: n.body ?? null };
  const s = NEWS.find((x) => x.slug === slug);
  return s ? { ...s, body: null } : null;
});

/** A local logo for a coupon college: the backend's logoPath when that file ships in /public, else /logos/<slug>.png.
 *  next/image only takes local paths here (no remote image hosts are configured). */
function logoFor(slug: string, logoPath?: string | null) {
  if (logoPath?.startsWith("/") && existsSync(join(process.cwd(), "public", logoPath))) return logoPath;
  return `/logos/${slug}.png`;
}

/** Homepage coupon tickets (GET /content/coupons), else the sample list. */
export const getCouponColleges = cache(async (): Promise<CouponCollege[]> => {
  type Row = { slug: string; shortLabel: string; name: string; city: string; logoPath?: string | null; courses?: string[]; couponCourses?: string[]; active?: boolean; sortOrder?: number };
  const rows = activeSorted(await live<Row[]>("/content/coupons", "content:coupons"))
    .filter((r) => r.slug && r.name)
    .map((r) => ({
      slug: r.slug, short: r.shortLabel || r.name, name: r.name, city: r.city,
      logo: logoFor(r.slug, r.logoPath),
      courses: r.courses ?? [], couponCourses: r.couponCourses ?? [],
    }));
  return orSample(rows, COUPON_COLLEGES);
});

export const getExams = cache(async () => EXAMS);
export const getCollegesByExam = cache(async (exam: string) => COLLEGES.filter((c) => c.cutoff?.exam === exam));
/** Lightweight index for client-side search suggestions and the compare picker. */
export const getCollegeIndex = cache(async () =>
  COLLEGES.map(({ slug, name, fullName, short, city }) => ({ slug, name, fullName, short, city })),
);
export type CollegeIndexItem = Awaited<ReturnType<typeof getCollegeIndex>>[number];
