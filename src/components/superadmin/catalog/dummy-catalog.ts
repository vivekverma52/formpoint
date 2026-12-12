/**
 * Catalog types + seed for Super Admin (Explore mirror).
 * Admin uses free-form string keys so new streams/courses can be added without FE union edits.
 */
import { CITIES, COLLEGES, COURSES, STREAMS } from "@/lib/data/sample";
import { FEE_BANDS, PACKAGE_STEPS, RATING_STEPS } from "@/lib/filters";

export interface CatalogStream {
  id: string;
  key: string;
  label: string;
  sortOrder: number;
  active: boolean;
}

export interface CatalogCourse {
  id: string;
  key: string;
  slug: string;
  fullName: string;
  duration: string;
  streamKey: string;
  sortOrder: number;
  active: boolean;
}

export interface CatalogProgramme {
  label: string;
  courseKey: string;
  feePerYear: number;
  durationYears: number;
  intake: number;
}

export interface CatalogCutoff {
  exam: string;
  close: number;
  unit: "rank" | "pct" | "score";
}

export interface CatalogCollege {
  id: string;
  slug: string;
  name: string;
  fullName: string;
  short: string;
  city: string;
  state: string;
  established: number;
  ownership: "Government" | "Private";
  streamKey: string;
  nirf: number;
  rating: number;
  ratingCount: number;
  highestLpa: number | null;
  averageLpa: number | null;
  placedPct: number | null;
  programmes: CatalogProgramme[];
  cutoff: CatalogCutoff | null;
  recruiters: string[];
  sponsored: boolean;
  updatedAt: string;
  source: string;
  active: boolean;
}

export interface CatalogCity {
  id: string;
  name: string;
  slug: string;
  code: string;
  pin?: string;
  active: boolean;
}

export interface CatalogFeeBand {
  id: string;
  label: string;
  min: number;
  max: number | null; // null = no upper bound
}

export interface CatalogFilterConfig {
  feeBands: CatalogFeeBand[];
  packageSteps: number[];
  ratingSteps: number[];
}

export interface CatalogState {
  streams: CatalogStream[];
  courses: CatalogCourse[];
  colleges: CatalogCollege[];
  cities: CatalogCity[];
  filters: CatalogFilterConfig;
}

let seq = 0;
/** Runtime ids only (after user actions). Seed uses stable ids to avoid SSR hydration mismatch. */
export const newId = (prefix: string) => `${prefix}_${++seq}_${Date.now().toString(36)}`;

const FEE_BOUNDS: Record<string, { min: number; max: number | null }> = {
  lt1: { min: 0, max: 1e5 },
  "1-2": { min: 1e5, max: 2e5 },
  "2-3": { min: 2e5, max: 3e5 },
  "3-5": { min: 3e5, max: 5e5 },
  "5p": { min: 5e5, max: null },
};

export function seedCatalog(): CatalogState {
  seq = 0;
  const streams: CatalogStream[] = STREAMS.map((s, i) => ({
    id: `str_${s.key}`,
    key: s.key,
    label: s.label,
    sortOrder: i + 1,
    active: true,
  }));

  const courses: CatalogCourse[] = COURSES.map((c, i) => ({
    id: `crs_${c.slug}`,
    key: c.key,
    slug: c.slug,
    fullName: c.fullName,
    duration: c.duration,
    streamKey: c.stream,
    sortOrder: i + 1,
    active: true,
  }));

  const colleges: CatalogCollege[] = COLLEGES.map((c) => ({
    id: `col_${c.slug}`,
    slug: c.slug,
    name: c.name,
    fullName: c.fullName,
    short: c.short,
    city: c.city,
    state: c.state,
    established: c.established,
    ownership: c.ownership,
    streamKey: c.stream,
    nirf: c.nirf,
    rating: c.rating,
    ratingCount: c.ratingCount,
    highestLpa: c.highestLpa,
    averageLpa: c.averageLpa,
    placedPct: c.placedPct,
    programmes: c.programmes.map((p) => ({
      label: p.label,
      courseKey: p.course,
      feePerYear: p.feePerYear,
      durationYears: p.durationYears,
      intake: p.intake,
    })),
    cutoff: c.cutoff
      ? { exam: c.cutoff.exam, close: c.cutoff.close, unit: c.cutoff.unit }
      : null,
    recruiters: [...c.recruiters],
    sponsored: Boolean(c.sponsored),
    updatedAt: c.updatedAt,
    source: c.source,
    active: true,
  }));

  const cities: CatalogCity[] = CITIES.map((c) => ({
    id: `cty_${c.slug}`,
    name: c.name,
    slug: c.slug,
    code: c.code,
    pin: c.pin,
    active: true,
  }));

  const filters: CatalogFilterConfig = {
    feeBands: FEE_BANDS.map((b) => ({
      id: b.id,
      label: b.label,
      min: FEE_BOUNDS[b.id]?.min ?? 0,
      max: FEE_BOUNDS[b.id]?.max ?? null,
    })),
    packageSteps: [...PACKAGE_STEPS],
    ratingSteps: [...RATING_STEPS],
  };

  return { streams, courses, colleges, cities, filters };
}

export function feeMatchesBand(fee: number, band: CatalogFeeBand): boolean {
  if (fee < band.min) return false;
  if (band.max !== null && fee >= band.max) return false;
  return true;
}

export function courseCountForStream(courses: CatalogCourse[], streamKey: string) {
  return courses.filter((c) => c.streamKey === streamKey && c.active).length;
}

export function collegeCountForStream(
  colleges: CatalogCollege[],
  courses: CatalogCourse[],
  streamKey: string,
) {
  const courseKeys = new Set(
    courses.filter((c) => c.streamKey === streamKey).map((c) => c.key),
  );
  return colleges.filter((c) =>
    c.active && (
      c.streamKey === streamKey ||
      c.programmes.some((p) => courseKeys.has(p.courseKey))
    ),
  ).length;
}

export function collegeCountForCourse(colleges: CatalogCollege[], courseKey: string) {
  return colleges.filter((c) => c.active && c.programmes.some((p) => p.courseKey === courseKey)).length;
}
