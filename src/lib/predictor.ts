/** Pure, framework-free predictor logic — unit-test this, not the UI. */
import { count } from "./format";
import type { Category, Chance, CutoffUnit } from "./types";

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
  const m = Math.max(0, Math.min(300, marks));
  let pct = 0;
  for (let i = 0; i < curve.length - 1; i++) {
    const [m1, p1] = curve[i]!;
    const [m2, p2] = curve[i + 1]!;
    if (m <= m1 && m >= m2) { pct = p2 + ((p1 - p2) * (m - m2)) / (m1 - m2); break; }
  }
  return { percentile: pct, rank: Math.max(1, Math.round(((100 - pct) / 100) * candidates)) };
}
