/**
 * Phase 4/5 CMS content: live data from autofill-service (GET /content/*, /scholarships).
 * Same resilience posture as `src/lib/exams.ts` — every call falls back to the illustrative
 * sample data (`src/lib/data/sample.ts`) rather than ever 500ing a page, since OPS may not
 * have populated every field (or the backend may be briefly unreachable).
 */
import "server-only";
import { cache } from "react";
import { ApiError, backendFetch } from "./backend/services";
import type {
  ContentCategory, ContentCategoryItem, GovtScholarship, HomeContentBundle, NewsArticle,
  PredictorConfigBundle, RankedCollege,
} from "./backend/types";
import { CATEGORIES, type Category, type CategoryItem } from "./data/categories";
import { FORM_DATES } from "./data/form-dates";
import { getExams } from "./exams";
import { windowsByName } from "./form-merge";

export const getHomeContent = cache(async (): Promise<HomeContentBundle | null> => {
  try {
    return await backendFetch<HomeContentBundle>("autofill", "/content/home", { next: { revalidate: 300, tags: ["content:home"] } });
  } catch {
    return null; // unavailable: callers fall back to sample data
  }
});

export const getNewsList = cache(async (limit = 20): Promise<NewsArticle[]> => {
  try {
    const rows = await backendFetch<NewsArticle[]>("autofill", `/content/news?limit=${limit}`, { next: { revalidate: 300, tags: ["content:news"] } });
    return Array.isArray(rows) ? rows : [];
  } catch {
    return [];
  }
});

/** One published article, or null if it doesn't exist (or isn't published). Throws only when the service is unreachable. */
export const getNewsBySlug = cache(async (slug: string): Promise<NewsArticle | null> => {
  try {
    return await backendFetch<NewsArticle>("autofill", `/content/news/${encodeURIComponent(slug)}`, { next: { revalidate: 300, tags: [`content:news:${slug}`] } });
  } catch (e) {
    if (e instanceof ApiError && (e.status === 404 || e.status === 400)) return null;
    return null; // unreachable: treat like "not found" rather than crashing the page — callers fall back to sample
  }
});

export const getCategories = cache(async (): Promise<ContentCategory[]> => {
  try {
    const rows = await backendFetch<ContentCategory[]>("autofill", "/content/categories", { next: { revalidate: 1800, tags: ["content:categories"] } });
    return Array.isArray(rows) ? rows : [];
  } catch {
    return [];
  }
});

export const getCategoryItems = cache(async (id: string): Promise<ContentCategoryItem[]> => {
  try {
    const rows = await backendFetch<ContentCategoryItem[]>("autofill", `/content/categories/${encodeURIComponent(id)}/items`, { next: { revalidate: 1800, tags: [`content:category:${id}`] } });
    return Array.isArray(rows) ? rows : [];
  } catch {
    return [];
  }
});

/**
 * Nav categories (header mega-menu + /category pages), shaped to match src/lib/data/categories.ts's
 * `Category` so CategoryNav/the category page don't need to know which source they came from.
 * Sample `CATEGORIES` fills in any category OPS hasn't set up in the CMS yet — this console can
 * replace them incrementally, same posture as the rest of the Phase 4 CMS rollout.
 */
export const getNavCategories = cache(async (): Promise<Category[]> => {
  const [list, exams] = await Promise.all([loadNavCategories(), getExams()]);
  // Form dates come from the same place as the forms board, so the menu can't disagree with it.
  const windowFor = windowsByName(exams, FORM_DATES);
  return list.map((c) => ({ ...c, forms: c.forms.map((f) => ({ ...f, ...windowFor(f.label) })) }));
});

async function loadNavCategories(): Promise<Category[]> {
  const cats = await getCategories();
  const active = cats.filter((c) => c.active);
  if (!active.length) return CATEGORIES;
  // Promise.all preserves order, so this already matches `active`'s sort_order.
  return Promise.all(active.map(async (c) => {
    const items = await getCategoryItems(c.id);
    const byList = (key: string): CategoryItem[] =>
      items.filter((i) => i.listKey === key).sort((a, b) => a.sortOrder - b.sortOrder).map((i) => ({ label: i.label, note: i.note ?? undefined, href: i.href ?? undefined }));
    const sample = CATEGORIES.find((x) => x.slug === c.slug);
    return {
      slug: c.slug, label: c.label, short: sample?.short ?? c.label.split(/\s+/)[0] ?? c.label,
      stream: sample?.stream, description: c.description ?? sample?.description ?? "",
      counselling: byList("counselling"), colleges: byList("colleges"), courses: byList("courses"), forms: byList("forms"),
    };
  }));
}

export const getGovtScholarships = cache(async (params: { stateCode?: string; schemeLevel?: string; limit?: number } = {}): Promise<GovtScholarship[]> => {
  try {
    const sp = new URLSearchParams();
    if (params.stateCode) sp.set("stateCode", params.stateCode);
    if (params.schemeLevel) sp.set("schemeLevel", params.schemeLevel);
    sp.set("limit", String(params.limit ?? 50));
    const rows = await backendFetch<GovtScholarship[]>("autofill", `/scholarships?${sp}`, { next: { revalidate: 1800, tags: ["scholarships:govt"] } });
    return Array.isArray(rows) ? rows : [];
  } catch {
    return [];
  }
});

/** GET /content/predictor (Phase 7) — null when unreachable or not yet configured; callers fall back to src/lib/predictor.ts's sample constants. */
export const getPredictorConfig = cache(async (): Promise<PredictorConfigBundle | null> => {
  try {
    return await backendFetch<PredictorConfigBundle>("autofill", "/content/predictor", { next: { revalidate: 1800, tags: ["content:predictor"] } });
  } catch {
    return null;
  }
});

/** GET /colleges/rankings?stream= (Phase 8) — bulk cross-institution rankings; empty until real institutions carry both a ranking and a course in that stream. */
export const getRankedColleges = cache(async (stream: string, limit = 20): Promise<RankedCollege[]> => {
  try {
    const rows = await backendFetch<RankedCollege[]>("autofill", `/colleges/rankings?stream=${encodeURIComponent(stream)}&limit=${limit}`, { next: { revalidate: 1800, tags: [`rankings:${stream}`] } });
    return Array.isArray(rows) ? rows : [];
  } catch {
    return [];
  }
});
