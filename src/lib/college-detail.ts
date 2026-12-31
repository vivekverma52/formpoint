/**
 * Real data for the college detail page (`/college/[slug]`), replacing the old fake-sample
 * lookup (`getCollege` in `lib/api.ts`, which only ever matched the 20 hand-built sample
 * colleges and 404'd on every real institution). Every field here is either real-and-present
 * or `null`/`[]` -- nothing is fabricated to fill a gap. Most of the 86k+ real institutions
 * only have identity + maybe a ranking; the richer sections (courses, placements, faculty,
 * alumni, hostels, admission steps) are seeded for a few hundred institutions so far, so
 * callers must render an honest "not yet available" state when a list comes back empty.
 */
import "server-only";
import { cache } from "react";
import { backendFetch } from "./backend/services";

export interface RealCourse {
  id: string;
  name: string;
  degreeName: string | null;
  specializationName: string | null;
  mode: string | null;
  durationMonths: number | null;
  intake: number | null;
  admissionProcess: string | null;
  applicationOpen: boolean;
  qualifyingExams: { examCode: string; minScore: number | null }[];
  feeByYear: { academicYear: string; categoryCode: string; quota: string; yearOfStudy: number | null; component: string; amountPaise: number; isRefundable: boolean }[];
}

export interface RealPlacement {
  id: string;
  courseId: string | null;
  academicYear: string;
  studentsPlaced: number | null;
  medianSalaryPaise: number | null;
  highestSalaryPaise: number | null;
  sourceUrl: string | null;
  verified: boolean;
  eligibleStudents: number | null;
  placedPct: number | null;
}

export interface RealRanking {
  id: string;
  body: string;
  gradeOrRank: string | null;
  score: number | null;
  category: string | null;
  year: number | null;
}

export interface RealAdmissionStep {
  id: string;
  stepNumber: number;
  title: string;
  description: string | null;
  documentRequired: string | null;
  deadlineNote: string | null;
}

export interface RealFaculty {
  id: string;
  name: string;
  designation: string | null;
  department: string | null;
  qualification: string | null;
}

export interface RealAlumni {
  id: string;
  name: string;
  batchYear: number | null;
  course: string | null;
  currentPosition: string | null;
  bioText: string | null;
  isFeatured: boolean;
}

export interface RealHostel {
  id: string;
  name: string;
  type: string;
  capacity: number | null;
  feePerYearPaise: number | null;
  amenities: string[];
  distanceFromCampusText: string | null;
}

export interface RealSimilarCollege {
  id: string;
  slug: string;
  name: string;
  cityName: string | null;
  stateCode: string | null;
  stateName: string | null;
}

/**
 * One real NIRF filing's faculty count. Some institutions file multiple separate NIRF
 * submissions (e.g. one per department/campus, each its own `irCode`) with genuinely
 * different faculty counts -- never summed or averaged, shown as distinct data points.
 */
export interface RealFacultyReport {
  irCode: string;
  facultyCount: number | null;
  reportYear: number | null;
  sourceUrl: string | null;
}

/** One real NIRF filing's expenditure for one financial year. Same multi-submission caveat as faculty reports. */
export interface RealFinancials {
  irCode: string;
  financialYear: string;
  capitalExpenditurePaise: number | null;
  operationalExpenditurePaise: number | null;
  sourceUrl: string | null;
}

export interface RealCollege {
  id: string;
  slug: string;
  name: string;
  shortName: string | null;
  institutionType: string | null;
  ownership: string | null;
  stateCode: string | null;
  stateName: string | null;
  districtName: string | null;
  addressLine: string | null;
  pincode: string | null;
  websiteUrl: string | null;
  email: string | null;
  phone: string | null;
  establishedYear: number | null;
  isPartner: boolean;
  verificationStatus: string | null;
  isSponsored: boolean;
  recruiters: string[];
  rankings: RealRanking[];
  averageRating: number | null;
  reviewCount: number;
  courses: RealCourse[];
  placements: RealPlacement[];
  admissionSteps: RealAdmissionStep[];
  faculty: RealFaculty[];
  alumni: RealAlumni[];
  hostels: RealHostel[];
  similar: RealSimilarCollege[];
  facultyReports: RealFacultyReport[];
  financials: RealFinancials[];
}

/**
 * Resolves a slug to its real institution id via the real `GET /colleges/by-slug/{slug}`
 * exact lookup. This used to search the slug's hyphen-to-space'd words against `GET
 * /colleges?q=`, which silently 404'd for every institution whose slug carries a numeric
 * disambiguation suffix (e.g. `hindu-college-4`, assigned when multiple institutions share a
 * base name) -- no institution's real name contains the literal digit, so that search always
 * returned zero rows for those. Falls back to the old search-based guess only if the exact
 * endpoint itself errors (network hiccup, not a routing/data problem), as a safety net.
 */
async function resolveBySlug(slug: string): Promise<{ id: string; name: string } | null> {
  try {
    const hit = await backendFetch<{ id?: unknown; slug?: unknown; name?: unknown }>(
      "autofill",
      `/colleges/by-slug/${encodeURIComponent(slug)}`,
      { next: { revalidate: 3600, tags: [`college:${slug}`] } },
    );
    if (hit?.id) return { id: String(hit.id), name: String(hit.name ?? "") };
  } catch {
    // fall through to the search-based safety net below
  }
  const guess = slug.replace(/-/g, " ");
  try {
    const rows = await backendFetch<{ id?: unknown; slug?: unknown; name?: unknown }[]>(
      "autofill",
      `/colleges?q=${encodeURIComponent(guess)}&limit=10`,
      { next: { revalidate: 3600, tags: [`college:${slug}`] } },
    );
    const hit = Array.isArray(rows) ? rows.find((r) => r?.slug === slug) : undefined;
    return hit ? { id: String(hit.id), name: String(hit.name ?? "") } : null;
  } catch {
    return null;
  }
}

const arr = <T,>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : []);
/** Every public sub-resource 404s/`throw`s the same way for an institution with nothing published yet -- treated as "empty", not an error. */
const safeFetch = async <T,>(path: string, tags: string[]): Promise<T[]> => {
  try {
    return arr<T>(await backendFetch<unknown>("autofill", path, { next: { revalidate: 1800, tags } }));
  } catch {
    return [];
  }
};

export const getRealCollege = cache(async (slug: string): Promise<RealCollege | null> => {
  const resolved = await resolveBySlug(slug);
  if (!resolved) return null;
  const { id } = resolved;
  const tag = `college:${slug}`;

  const [detail, rankings, reviews, courses, placements, admissionSteps, faculty, alumni, hostels, similar, facultyReports, financials] = await Promise.all([
    backendFetch<Record<string, unknown>>("autofill", `/colleges/${id}`, { next: { revalidate: 1800, tags: [tag] } }).catch(() => null),
    safeFetch<Record<string, unknown>>(`/colleges/${id}/rankings`, [tag]),
    backendFetch<{ averageRating?: unknown; count?: unknown }>("autofill", `/colleges/${id}/reviews?limit=1`, { next: { revalidate: 1800, tags: [tag] } }).catch(() => null),
    safeFetch<Record<string, unknown>>(`/colleges/${id}/courses/public`, [tag]),
    safeFetch<Record<string, unknown>>(`/colleges/${id}/placements`, [tag]),
    safeFetch<Record<string, unknown>>(`/colleges/${id}/admission-steps/public`, [tag]),
    safeFetch<Record<string, unknown>>(`/colleges/${id}/faculty/public`, [tag]),
    safeFetch<Record<string, unknown>>(`/colleges/${id}/alumni/public`, [tag]),
    safeFetch<Record<string, unknown>>(`/colleges/${id}/hostels/public`, [tag]),
    safeFetch<Record<string, unknown>>(`/colleges/${id}/similar?limit=6`, [tag]),
    safeFetch<Record<string, unknown>>(`/colleges/${id}/faculty-reports/public`, [tag]),
    safeFetch<Record<string, unknown>>(`/colleges/${id}/financials/public`, [tag]),
  ]);
  if (!detail) return null;

  const s = (v: unknown): string | null => (v == null ? null : String(v));
  const n = (v: unknown): number | null => (typeof v === "number" ? v : null);

  return {
    id,
    slug: s(detail.slug) ?? slug,
    name: s(detail.name) ?? resolved.name,
    shortName: s(detail.shortName),
    institutionType: s(detail.institutionType),
    ownership: s(detail.ownership),
    stateCode: s(detail.stateCode),
    stateName: s(detail.stateName),
    districtName: s(detail.districtName),
    addressLine: s(detail.addressLine),
    pincode: s(detail.pincode),
    websiteUrl: s(detail.websiteUrl),
    email: s(detail.email),
    phone: s(detail.phone),
    establishedYear: n(detail.establishedYear),
    isPartner: Boolean(detail.isPartner),
    verificationStatus: s(detail.verificationStatus),
    isSponsored: Boolean(detail.isSponsored),
    recruiters: arr<string>(detail.recruiters),
    rankings: rankings.map((r) => ({
      id: s(r.id) ?? "",
      body: s(r.body) ?? "",
      gradeOrRank: s(r.gradeOrRank),
      score: n(r.score),
      category: s(r.category),
      year: n(r.year),
    })),
    averageRating: n(reviews?.averageRating),
    reviewCount: n(reviews?.count) ?? 0,
    courses: courses.map((c) => ({
      id: s(c.id) ?? "",
      name: s(c.name) ?? "",
      degreeName: s(c.degreeName),
      specializationName: s(c.specializationName),
      mode: s(c.mode),
      durationMonths: n(c.durationMonths),
      intake: n(c.intake),
      admissionProcess: s(c.admissionProcess),
      applicationOpen: Boolean(c.applicationOpen),
      qualifyingExams: arr<{ examCode?: unknown; minScore?: unknown }>(c.qualifyingExams).map((e) => ({ examCode: s(e.examCode) ?? "", minScore: n(e.minScore) })),
      feeByYear: arr<Record<string, unknown>>(c.feeByYear).map((f) => ({
        academicYear: s(f.academicYear) ?? "", categoryCode: s(f.categoryCode) ?? "", quota: s(f.quota) ?? "",
        yearOfStudy: n(f.yearOfStudy), component: s(f.component) ?? "", amountPaise: n(f.amountPaise) ?? 0, isRefundable: Boolean(f.isRefundable),
      })),
    })),
    placements: placements.map((p) => ({
      id: s(p.id) ?? "", courseId: s(p.courseId), academicYear: s(p.academicYear) ?? "",
      studentsPlaced: n(p.studentsPlaced), medianSalaryPaise: n(p.medianSalaryPaise), highestSalaryPaise: n(p.highestSalaryPaise),
      sourceUrl: s(p.sourceUrl), verified: Boolean(p.verified), eligibleStudents: n(p.eligibleStudents), placedPct: n(p.placedPct),
    })),
    admissionSteps: admissionSteps
      .map((a) => ({ id: s(a.id) ?? "", stepNumber: n(a.stepNumber) ?? 0, title: s(a.title) ?? "", description: s(a.description), documentRequired: s(a.documentRequired), deadlineNote: s(a.deadlineNote) }))
      .sort((a, b) => a.stepNumber - b.stepNumber),
    faculty: faculty.map((f) => ({ id: s(f.id) ?? "", name: s(f.name) ?? "", designation: s(f.designation), department: s(f.department), qualification: s(f.qualification) })),
    alumni: alumni.map((a) => ({ id: s(a.id) ?? "", name: s(a.name) ?? "", batchYear: n(a.batchYear), course: s(a.course), currentPosition: s(a.currentPosition), bioText: s(a.bioText), isFeatured: Boolean(a.isFeatured) })),
    hostels: hostels.map((h) => ({ id: s(h.id) ?? "", name: s(h.name) ?? "", type: s(h.type) ?? "", capacity: n(h.capacity), feePerYearPaise: n(h.feePerYearPaise), amenities: arr<string>(h.amenities), distanceFromCampusText: s(h.distanceFromCampusText) })),
    similar: similar.map((x) => ({ id: s(x.id) ?? "", slug: s(x.slug) ?? "", name: s(x.name) ?? "", cityName: s(x.cityName), stateCode: s(x.stateCode), stateName: s(x.stateName) })),
    facultyReports: facultyReports.map((f) => ({ irCode: s(f.irCode) ?? "", facultyCount: n(f.facultyCount), reportYear: n(f.reportYear), sourceUrl: s(f.sourceUrl) })),
    financials: financials.map((f) => ({
      irCode: s(f.irCode) ?? "", financialYear: s(f.financialYear) ?? "",
      capitalExpenditurePaise: n(f.capitalExpenditurePaise), operationalExpenditurePaise: n(f.operationalExpenditurePaise), sourceUrl: s(f.sourceUrl),
    })),
  };
});

/** All real published-college slugs, for `generateStaticParams` -- NOT every one of 86k+ rows (would make every deploy rebuild them all); a representative set pre-builds at deploy time and everything else is generated on first request via ISR (`revalidate` on this page). */
export const getKnownCollegeSlugs = cache(async (limit = 200): Promise<{ slug: string }[]> => {
  try {
    const rows = await backendFetch<{ slug?: unknown }[]>("autofill", `/colleges?limit=${limit}`, { next: { revalidate: 86400, tags: ["colleges:slugs"] } });
    return Array.isArray(rows) ? rows.map((r) => ({ slug: String(r?.slug ?? "") })).filter((r) => r.slug) : [];
  } catch {
    return [];
  }
});
