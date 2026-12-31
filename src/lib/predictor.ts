/** Pure, framework-free predictor logic — unit-test this, not the UI. */
import { count } from "./format";
import type { Category, Chance, CutoffUnit, ExamKey } from "./types";

/** [rank multiplier, percentile/score relaxation] per category. Sample values. */
export const CATEGORY_RELAX: Record<Category, [number, number]> = {
  General: [1, 0],
  EWS: [1.3, 0.6],
  OBC: [1.6, 1.2],
  SC: [4.5, 4],
  ST: [7, 6],
};
export const CATEGORIES = Object.keys(CATEGORY_RELAX) as Category[];

export function closingFor(close: number, unit: CutoffUnit, cat: Category, relaxTable: Record<Category, [number, number]> = CATEGORY_RELAX): number {
  const [mult, relax] = relaxTable[cat];
  if (unit === "pct") return +(close - relax).toFixed(1);
  if (unit === "score") return Math.round(close - relax * 12);
  return Math.round(close * mult);
}

/** Higher is better for pct/score; lower is better for rank. */
export function chanceFor(value: number, closing: number, unit: CutoffUnit): Chance {
  if (unit === "pct") return value >= closing + 0.3 ? "safe" : value >= closing - 0.4 ? "likely" : "reach";
  if (unit === "score") return value >= closing + 15 ? "safe" : value >= closing - 10 ? "likely" : "reach";
  return value <= closing * 0.8 ? "safe" : value <= closing * 1.25 ? "likely" : "reach";
}

/**
 * Where a value sits against last year's closing value, on a 0–100 track from "comfortably in" (0) to "well out"
 * (100), with the cutoff at 50. Zone edges are chanceFor()'s thresholds, and the marker is kept inside the zone of
 * the chance it's given, so the picture always matches the Safe / Likely / Reach label (even on a rounding edge).
 */
export function chanceTrack(value: number, closing: number, unit: CutoffUnit, chance: Chance) {
  let pos: number, safeEnd: number, likelyEnd: number;
  if (unit === "rank") {
    // ratio 0 → 0, 1 (at the cutoff) → 50, 2 or worse → 100
    [pos, safeEnd, likelyEnd] = [(value / closing) * 50, 0.8 * 50, 1.25 * 50];
  } else {
    // pct / score: how far below the cutoff, scaled so ±span fills the track
    const span = unit === "pct" ? 1.5 : 50;
    const at = (below: number) => 50 + (below / span) * 50;
    [pos, safeEnd, likelyEnd] = unit === "pct" ? [at(closing - value), at(-0.3), at(0.4)] : [at(closing - value), at(-15), at(10)];
  }
  const [lo, hi] = chance === "safe" ? [0, safeEnd] : chance === "likely" ? [safeEnd, likelyEnd] : [likelyEnd, 100];
  return { pos: Math.max(lo, Math.min(hi, pos)), safeEnd, likelyEnd };
}

/** "1,456 ranks inside the cutoff", "0.4 percentile below the cutoff"… in plain words. */
export function marginText(value: number, closing: number, unit: CutoffUnit): string {
  if (unit === "rank") {
    const d = closing - value;
    if (d === 0) return "Exactly at last year's cutoff";
    return `${count(Math.abs(d))} rank${Math.abs(d) === 1 ? "" : "s"} ${d > 0 ? "inside" : "outside"} the cutoff`;
  }
  const d = unit === "pct" ? Math.round((value - closing) * 10) / 10 : Math.round(value - closing);
  if (d === 0) return "Exactly at last year's cutoff";
  const what = unit === "pct" ? "percentile" : Math.abs(d) === 1 ? "mark" : "marks";
  return `${Math.abs(d)} ${what} ${d > 0 ? "above" : "below"} the cutoff`;
}

/** Sample JEE Main marks→percentile curve: [marks, percentile], descending. */
export const JEE_CURVE: [number, number][] = [
  [300, 100], [250, 99.99], [200, 99.6], [180, 99.2], [150, 98.4], [120, 96.6],
  [100, 94.2], [80, 89], [60, 79], [40, 58], [20, 25], [0, 0],
];
export const JEE_CANDIDATES = 1_400_000;

export function jeeMainEstimate(marks: number, curve: [number, number][] = JEE_CURVE, candidates: number = JEE_CANDIDATES) {
  return rankEstimate(marks, curve, candidates, 300);
}

/** Marks → percentile → rank for any exam: reads the percentile off a descending [marks, percentile] curve. */
export function rankEstimate(marks: number, curve: [number, number][], candidates: number, max: number) {
  const m = Math.max(0, Math.min(max, marks));
  let pct = 0;
  for (let i = 0; i < curve.length - 1; i++) {
    const [m1, p1] = curve[i]!;
    const [m2, p2] = curve[i + 1]!;
    if (m <= m1 && m >= m2) { pct = p2 + ((p1 - p2) * (m - m2)) / (m1 - m2); break; }
  }
  return { percentile: pct, rank: Math.max(1, Math.round(((100 - pct) / 100) * candidates)) };
}

/** A rank-predictor exam: its marks→percentile curve, full marks and roughly how many sit it. */
export interface RankExam {
  key: ExamKey;
  max: number;
  candidates: number;
  /** [marks, percentile], best marks first. */
  curve: [number, number][];
  /** What the college predictor takes for this exam, so "Find colleges" can hand the result over. */
  result: "rank" | "pct";
  /** Prefilled example in the marks box. */
  example: number;
}

/** Rank tables are easier to read and check than percentiles: [marks, rank] → [marks, percentile]. */
const fromRanks = (candidates: number, rows: [number, number][]): [number, number][] =>
  rows.map(([m, r]) => [m, +(100 - (r / candidates) * 100).toFixed(4)]);

/** Sample curves (replace with each exam's published data). JEE Main can also come from the CMS. */
export const RANK_EXAMS: RankExam[] = [
  { key: "JEE Main", max: 300, candidates: JEE_CANDIDATES, curve: JEE_CURVE, result: "rank", example: 160 },
  {
    key: "JEE Advanced", max: 360, candidates: 180_000, result: "rank", example: 180,
    curve: fromRanks(180_000, [[360, 1], [330, 8], [300, 40], [270, 150], [240, 500], [210, 1400], [180, 3500], [150, 8000], [120, 16000], [100, 24000], [80, 36000], [60, 55000], [40, 90000], [20, 140000], [0, 180000]]),
  },
  {
    key: "NEET UG", max: 720, candidates: 2_300_000, result: "rank", example: 600,
    curve: fromRanks(2_300_000, [[720, 1], [700, 60], [680, 800], [650, 6000], [620, 17000], [600, 27000], [550, 62000], [500, 115000], [450, 190000], [400, 285000], [350, 405000], [300, 555000], [250, 750000], [200, 1_000_000], [150, 1_310_000], [100, 1_690_000], [50, 2_040_000], [0, 2_300_000]]),
  },
  {
    key: "CAT", max: 198, candidates: 300_000, result: "pct", example: 90,
    curve: [[198, 100], [150, 99.99], [120, 99.9], [100, 99.5], [90, 99], [80, 98], [70, 96.5], [60, 94], [50, 90], [40, 83], [30, 70], [20, 50], [10, 22], [0, 0]],
  },
  {
    key: "CLAT", max: 120, candidates: 70_000, result: "rank", example: 85,
    curve: fromRanks(70_000, [[120, 1], [110, 12], [105, 60], [100, 250], [95, 700], [90, 1500], [85, 2800], [80, 4500], [75, 7000], [70, 10000], [60, 18000], [50, 28000], [40, 40000], [30, 52000], [20, 62000], [0, 70000]]),
  },
];

/**
 * Share of the candidates ranked ahead of you who are in your category, to turn an All-India rank into a category
 * rank. General candidates use the common rank list, so theirs is the All-India rank. Sample values.
 */
export const CATEGORY_SHARE: Record<Category, number> = { General: 1, EWS: 0.1, OBC: 0.27, SC: 0.08, ST: 0.03 };
export const categoryRank = (allIndia: number, cat: Category) => Math.max(1, Math.round(allIndia * CATEGORY_SHARE[cat]));

/** The marks where the curve crosses the 98th percentile: above it, each mark is worth many ranks. */
export function steepFrom(curve: [number, number][], max: number): number {
  for (let i = 0; i < curve.length - 1; i++) {
    const [m1, p1] = curve[i]!, [m2, p2] = curve[i + 1]!;
    if (p1 >= 98 && p2 < 98) return Math.round(m2 + ((98 - p2) * (m1 - m2)) / (p1 - p2));
  }
  return Math.round(max / 2);
}
