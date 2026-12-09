import type { College, Stream } from "./types";

/**
 * Ranking agencies shown across the site (the /rankings table and the home "Ranking" column).
 * Only NIRF comes from college data today; the other agencies' ranks and every list size below are
 * sample values until real feeds are wired in.
 */
export const AGENCIES = [
  { key: "nirf", name: "NIRF", year: 2025 },
  { key: "indiatoday", name: "India Today", year: 2026 },
  { key: "theweek", name: "The Week", year: 2026 },
  { key: "outlook", name: "Outlook", year: 2025 },
] as const;

export type Agency = (typeof AGENCIES)[number];
export type AgencyKey = Agency["key"];

/** How many colleges each agency ranks per stream ("#3 out of 200"). Sample values. */
const LIST_SIZE: Record<AgencyKey, Record<Stream, number>> = {
  nirf: { Engineering: 200, Management: 100, Medical: 50, Law: 40, Commerce: 100 },
  indiatoday: { Engineering: 308, Management: 210, Medical: 140, Law: 100, Commerce: 240 },
  theweek: { Engineering: 146, Management: 120, Medical: 80, Law: 60, Commerce: 150 },
  outlook: { Engineering: 200, Management: 150, Medical: 60, Law: 25, Commerce: 120 },
};

/** Stable per-college number, so sample ranks don't change between renders. */
function seed(slug: string): number {
  return [...slug].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) % 9973, 7);
}

export interface AgencyRank { agency: Agency; rank: number; total: number }

/** Every agency's rank for a college: NIRF is real, the rest are sample values close to it. */
export function agencyRanks(c: Pick<College, "slug" | "nirf" | "stream">): AgencyRank[] {
  const h = seed(c.slug);
  return AGENCIES.map((agency, i) => {
    const total = LIST_SIZE[agency.key][c.stream];
    const raw = i === 0 ? c.nirf : Math.max(1, c.nirf + (((h + i * 13) % 7) - 3));
    return { agency, rank: Math.min(raw, total), total };
  });
}

/**
 * The single ranking to headline for a college: its best (lowest) rank across agencies.
 * Ties start from a per-college agency so the column doesn't show the same agency on every row.
 */
export function headlineRank(c: Pick<College, "slug" | "nirf" | "stream">): AgencyRank {
  const all = agencyRanks(c);
  const start = seed(c.slug) % all.length;
  let best = all[start]!;
  for (let k = 1; k < all.length; k++) {
    const r = all[(start + k) % all.length]!;
    if (r.rank < best.rank) best = r;
  }
  return best;
}
