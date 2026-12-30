import type { MetadataRoute } from "next";
import { getAllCollegeSlugs, searchColleges } from "@/lib/api";
import { getNewsList } from "@/lib/content";
import { CATEGORIES } from "@/lib/data/categories";
import { STREAMS } from "@/lib/data/sample";
import { getExams } from "@/lib/exams";
import { parseFilters } from "@/lib/filters";
import { allSeoCombos, MIN_RESULTS_TO_INDEX, seoSlug } from "@/lib/seo-paths";
import { absoluteUrl } from "@/lib/site";

/**
 * At scale, split this into a sitemap index with `generateSitemaps()` —
 * one file per 50,000 URLs (colleges, SEO listings, exams, news).
 *
 * Not listed: /directory/[id] pages. There are ~38,000 and the directory API only pages 20 at a time; add them
 * through generateSitemaps() once the backend can return every id and slug in one call.
 */
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [colleges, exams, news] = await Promise.all([getAllCollegeSlugs(), getExams(), getNewsList(500)]);
  const listings: MetadataRoute.Sitemap = [];
  for (const combo of allSeoCombos()) {
    const slug = seoSlug(combo);
    if (!slug) continue;
    const { total } = await searchColleges({ ...parseFilters({}), ...combo });
    if (total >= MIN_RESULTS_TO_INDEX) listings.push({ url: absoluteUrl(`/colleges/${slug}`), changeFrequency: "weekly", priority: 0.7 });
  }
  return [
    { url: absoluteUrl("/"), changeFrequency: "daily", priority: 1 },
    { url: absoluteUrl("/predictor"), changeFrequency: "weekly", priority: 0.8 },
    { url: absoluteUrl("/coupons"), changeFrequency: "weekly", priority: 0.7 },
    { url: absoluteUrl("/rankings"), changeFrequency: "monthly", priority: 0.8 },
    // Each stream's rankings page is its own canonical (see app/rankings/page.tsx); Engineering is /rankings itself.
    ...STREAMS.filter((st) => st.key !== "Engineering").map((st) => ({ url: absoluteUrl(`/rankings?stream=${encodeURIComponent(st.key)}`), changeFrequency: "monthly" as const, priority: 0.7 })),
    { url: absoluteUrl("/forms"), changeFrequency: "daily", priority: 0.8 },
    { url: absoluteUrl("/directory"), changeFrequency: "weekly", priority: 0.7 },
    { url: absoluteUrl("/exams"), changeFrequency: "daily", priority: 0.8 },
    { url: absoluteUrl("/scholarships"), changeFrequency: "weekly", priority: 0.7 },
    { url: absoluteUrl("/news"), changeFrequency: "daily", priority: 0.6 },
    { url: absoluteUrl("/privacy"), changeFrequency: "yearly", priority: 0.2 },
    ...(exams ?? []).map((e) => ({ url: absoluteUrl(`/exams/${encodeURIComponent(e.code)}`), changeFrequency: "daily" as const, priority: 0.8 })),
    // Headline-only items are noindex (see app/news/[slug]/page.tsx), so only articles with a body are listed.
    ...news.filter((n) => n.body).map((n) => ({ url: absoluteUrl(`/news/${n.slug}`), ...(n.publishedAt ? { lastModified: n.publishedAt } : {}), changeFrequency: "monthly" as const, priority: 0.5 })),
    ...CATEGORIES.map((c) => ({ url: absoluteUrl(`/category/${c.slug}`), changeFrequency: "weekly" as const, priority: 0.8 })),
    ...listings,
    ...colleges.map((c) => ({ url: absoluteUrl(`/college/${c.slug}`), lastModified: c.updatedAt, changeFrequency: "weekly" as const, priority: 0.9 })),
  ];
}
