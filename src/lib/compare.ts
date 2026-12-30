/**
 * College comparison by the parameters a student picks: what each parameter means, each college's value on it,
 * and the verdict (who is best on most of the picked parameters). Pure: no fetching, no UI.
 */
import type { CollegeDetail, CourseDetail } from "./backend/types";
import type { PlacementRow, RankingEntry } from "./directory";
import { ownershipLabel } from "./directory";
import { lakh } from "./format";
import type { IconName } from "@/components/ui";

export const MAX_COMPARE = 4;

export type ParamKey =
  | "rank" | "naac" | "fees" | "median" | "highest" | "roi" | "placed" | "courses"
  | "exams" | "ownership" | "established" | "location";

export interface CompareParam {
  key: ParamKey;
  label: string;
  /** Chip text in the one-line "Compare on" row. */
  short: string;
  icon: IconName;
  color: string;
  /** Which way is better. Facts (ownership, location…) have none and never count towards the verdict. */
  better?: "low" | "high";
  hint: string;
}

export const PARAMS: CompareParam[] = [
  { key: "rank", label: "NIRF rank", short: "NIRF", icon: "trophy", color: "#2563eb", better: "low", hint: "Lower is better" },
  { key: "naac", label: "NAAC grade", short: "NAAC", icon: "award", color: "#7c3aed", better: "high", hint: "A++ is the top grade" },
  { key: "fees", label: "Fees / year", short: "Fees", icon: "rupee", color: "#e11d48", better: "low", hint: "Cheapest tuition" },
  { key: "median", label: "Median package", short: "Median package", icon: "briefcase", color: "#059669", better: "high", hint: "Latest year" },
  { key: "highest", label: "Highest package", short: "Top package", icon: "star", color: "#d97706", better: "high", hint: "Latest year" },
  { key: "roi", label: "ROI", short: "ROI", icon: "chart", color: "#ea580c", better: "high", hint: "Package ÷ fees" },
  { key: "placed", label: "Placement rate", short: "Placed %", icon: "percent", color: "#0d9488", better: "high", hint: "Students placed" },
  { key: "courses", label: "Courses offered", short: "Courses", icon: "cap", color: "#4f46e5", better: "high", hint: "Listed courses" },
  { key: "exams", label: "Entrance exams", short: "Exams", icon: "form", color: "#64748b", hint: "Exams accepted" },
  { key: "ownership", label: "Ownership", short: "Ownership", icon: "landmark", color: "#64748b", hint: "Government or private" },
  { key: "established", label: "Established", short: "Founded", icon: "clock", color: "#64748b", hint: "Year founded" },
  { key: "location", label: "Location", short: "Location", icon: "pin", color: "#64748b", hint: "District, state" },
];
export const PARAM_KEYS = PARAMS.map((p) => p.key);
export const DEFAULT_PARAMS: ParamKey[] = ["rank", "fees", "median", "roi"];

/** `?p=` absent → the defaults; `?p=` empty → none picked; otherwise the known keys, in the table's order. */
export function parseParams(raw: string | undefined): ParamKey[] {
  if (raw === undefined) return DEFAULT_PARAMS;
  const picked = new Set(raw.split(",").map((x) => x.trim()));
  return PARAM_KEYS.filter((k) => picked.has(k));
}

export interface Cell {
  /** What the board shows, e.g. "#12", "₹2.3L", "Not published yet". */
  text: string;
  /** Small line under it, e.g. "NIRF 2025 · Engineering". */
  sub?: string;
  /** Comparable number (null when missing, or for facts). */
  score: number | null;
  missing?: boolean;
}

export interface CollegeData {
  college: CollegeDetail;
  rankings: RankingEntry[];
  courses: CourseDetail[];
  placements: PlacementRow[];
}

const NAAC_ORDER: Record<string, number> = { "A++": 8, "A+": 7, A: 6, "B++": 5, "B+": 4, B: 3, C: 2, D: 1 };
const pretty = (s: string) => s.toLowerCase().replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
const examName = (code: string) => pretty(code).replace(/\bJee\b/g, "JEE").replace(/\bNeet\b/g, "NEET").replace(/\bCat\b/g, "CAT")
  .replace(/\bCuet\b/g, "CUET").replace(/\bGate\b/g, "GATE").replace(/\bClat\b/g, "CLAT").replace(/\bUg\b/g, "UG").replace(/\bPg\b/g, "PG");
const none = (text = "Not published yet"): Cell => ({ text, score: null, missing: true });
const rankNumber = (result: string) => (/^#\d+$/.test(result) ? Number(result.slice(1)) : null);

/** A college's NIRF ranks from its latest NIRF year (numeric ranks only; bands like "101-150" are left out). */
const latestNirf = (rankings: RankingEntry[]) => {
  const nirf = rankings.filter((r) => r.agency === "NIRF" && rankNumber(r.result) !== null);
  const year = Math.max(0, ...nirf.map((r) => r.year ?? 0));
  return nirf.filter((r) => (r.year ?? 0) === year);
};
const LIST_PREFERENCE = ["OVERALL", "UNIVERSITY", "ENGINEERING", "MANAGEMENT", "MEDICAL", "LAW", "PHARMACY"];

/**
 * The NIRF list to compare on: colleges sit in several (Engineering, Overall, Architecture…), and ranks from
 * different lists don't compare. Picks the list most of the colleges share, preferring Overall; null when no two do.
 */
export function sharedNirfList(all: RankingEntry[][]): string | null {
  const counts = new Map<string, number>();
  for (const rankings of all) for (const c of new Set(latestNirf(rankings).map((r) => r.category ?? ""))) if (c) counts.set(c, (counts.get(c) ?? 0) + 1);
  const pref = (c: string) => { const i = LIST_PREFERENCE.indexOf(c); return i === -1 ? LIST_PREFERENCE.length : i; };
  const [best] = [...counts.entries()].filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1] || pref(a[0]) - pref(b[0]) || a[0].localeCompare(b[0]));
  return best?.[0] ?? null;
}

/** Every parameter's cell for one college. `nirfList` is the shared NIRF list (see sharedNirfList). */
export function cellsFor({ college, rankings, courses, placements }: CollegeData, nirfList: string | null = null): Record<ParamKey, Cell> {
  // NIRF: the shared list's rank is scored. Without a shared list, the college's own best list is scored; a rank on a
  // list the others aren't on, or another body's rank, is shown but not scored.
  const nirf = latestNirf(rankings).sort((a, b) => rankNumber(a.result)! - rankNumber(b.result)!);
  const onList = nirfList ? nirf.find((r) => r.category === nirfList) : null;
  const own = nirf.find((r) => r.category === "OVERALL") ?? nirf[0];
  const shown = onList ?? own;
  const otherRank = rankings.filter((r) => r.agency !== "NIRF" && r.agency !== "NAAC" && rankNumber(r.result) !== null)
    .sort((a, b) => (b.year ?? 0) - (a.year ?? 0))[0];
  const listName = (r: RankingEntry) => ["NIRF", r.year, r.category && pretty(r.category).replace(/ And /g, " & ")].filter(Boolean).join(" · ");
  const rank: Cell = shown
    ? {
        text: shown.result,
        sub: onList || !nirfList ? listName(shown) : `${listName(shown)} (other list)`,
        score: onList || !nirfList ? rankNumber(shown.result) : null,
      }
    : otherRank
      ? { text: otherRank.result, sub: `${pretty(otherRank.agency)} ${otherRank.year ?? ""} · not NIRF`.trim(), score: null }
      : none("Not ranked yet");

  const naacRow = rankings.filter((r) => r.agency === "NAAC").sort((a, b) => (b.year ?? 0) - (a.year ?? 0))[0];
  const naacGrade = naacRow?.result.toUpperCase().replace(/\s+/g, "");
  const naac: Cell = naacRow
    ? { text: naacRow.result, sub: naacRow.year ? `NAAC ${naacRow.year}` : "NAAC", score: NAAC_ORDER[naacGrade ?? ""] ?? null }
    : none("Not accredited yet");

  const tuition = courses.flatMap((c) => c.feeByYear.filter((f) => f.component === "TUITION").map((f) => f.amountPaise));
  const feePaise = tuition.length ? Math.min(...tuition) : null;
  const fees: Cell = feePaise !== null ? { text: lakh(feePaise / 100), sub: "Tuition, from", score: feePaise } : none();

  const latest = placements[0];
  const median: Cell = latest?.median != null
    ? { text: lakh(latest.median), sub: latest.year ?? undefined, score: latest.median } : none();
  const highest: Cell = latest?.highest != null
    ? { text: lakh(latest.highest), sub: latest.year ?? undefined, score: latest.highest } : none();
  const ratio = latest?.median != null && feePaise ? latest.median / (feePaise / 100) : null;
  const roi: Cell = ratio !== null ? { text: `${ratio.toFixed(2)}×`, sub: "Package ÷ fees", score: +ratio.toFixed(2) } : none("Needs fees + package");
  const pct = latest?.placed != null && latest.total ? Math.round((latest.placed / latest.total) * 100) : null;
  const placed: Cell = pct !== null
    ? { text: `${pct}%`, sub: `${latest!.placed} of ${latest!.total}`, score: pct }
    : latest?.placed != null ? { text: `${latest.placed}`, sub: "students placed", score: null } : none();

  const courseCount = courses.length;
  const coursesCell: Cell = courseCount ? { text: String(courseCount), sub: courseCount === 1 ? "course" : "courses", score: courseCount } : none("None listed");
  const examCodes = [...new Set(courses.flatMap((c) => c.qualifyingExams.map((e) => e.examCode)))];
  const exams: Cell = examCodes.length
    ? { text: examCodes.slice(0, 2).map(examName).join(", "), sub: examCodes.length > 2 ? `+${examCodes.length - 2} more` : undefined, score: null }
    : none("None listed");

  return {
    rank, naac, fees, median, highest, roi, placed, courses: coursesCell, exams,
    ownership: college.ownership ? { text: ownershipLabel(college.ownership), score: null } : none("—"),
    established: college.establishedYear ? { text: String(college.establishedYear), score: null } : none("—"),
    location: { text: college.districtName ? pretty(college.districtName) : college.stateName ?? "—", sub: college.districtName ? college.stateName ?? undefined : undefined, score: null },
  };
}

export interface Verdict {
  /** Index of each row's best college(s), for the parameters that could be compared. */
  best: Partial<Record<ParamKey, number[]>>;
  /** Wins per college, in column order. */
  wins: number[];
  /** Scored parameters with values for at least two colleges. */
  compared: ParamKey[];
  /** Picked scored parameters nobody (or only one college) has published. */
  missing: ParamKey[];
  leaders: number[];
}

/** Who is best on each picked parameter, and who is best on the most. Ties share the win. */
export function verdict(cells: Record<ParamKey, Cell>[], picked: ParamKey[]): Verdict {
  const best: Verdict["best"] = {};
  const wins = cells.map(() => 0);
  const compared: ParamKey[] = [];
  const missing: ParamKey[] = [];
  for (const key of picked) {
    const p = PARAMS.find((x) => x.key === key)!;
    if (!p.better) continue;
    const vals = cells.map((c) => c[key].score);
    const present = vals.filter((v): v is number => v !== null);
    if (present.length < 2) { missing.push(key); continue; }
    const top = p.better === "low" ? Math.min(...present) : Math.max(...present);
    const idx = vals.flatMap((v, i) => (v === top ? [i] : []));
    best[key] = idx;
    idx.forEach((i) => { wins[i]! += 1; });
    compared.push(key);
  }
  const most = Math.max(0, ...wins);
  const leaders = most > 0 ? wins.flatMap((w, i) => (w === most ? [i] : [])) : [];
  return { best, wins, compared, missing, leaders };
}

/** "AB", "IIT", "AIIMS"-style initials for a badge. */
export function initials(name: string): string {
  const words = name.replace(/[^A-Za-z\s]/g, " ").split(/\s+/).filter((w) => w && !/^(of|and|the|for|in|at)$/i.test(w));
  return words.slice(0, 3).map((w) => w[0]!.toUpperCase()).join("") || "?";
}
