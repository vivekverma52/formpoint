import { COLLEGES } from "./data/sample";
import type { College } from "./types";

/**
 * FormPoint's own ranking of the built-in colleges: best rated first, ties broken by the better NIRF rank.
 * Shared by the home "Top colleges ranked by FormPoint" carousel and the college page, so both agree.
 */
export const FORMPOINT_RANKING: College[] = [...COLLEGES].sort((a, b) => b.rating - a.rating || a.nirf - b.nirf);

const RANK = new Map(FORMPOINT_RANKING.map((c, i) => [c.slug, i + 1]));

/** A college's FormPoint rank (1 = best), or null for a college outside the built-in list. */
export const formpointRank = (slug: string): number | null => RANK.get(slug) ?? null;
