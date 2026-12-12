/**
 * Government scholarship catalog: autofill-service GET /scholarships (public).
 *
 * ASSUMED SHAPE: the Microservices Reference gives the path but not the fields. readScholarship() accepts the
 * likely names; adjust it here once the DTO is confirmed. Amounts are shown only when they come as text or as
 * a *Paise number (the platform keeps money in paise), never guessed from a bare number.
 */
import "server-only";
import { cache } from "react";
import { backendFetch } from "./backend/services";
import { rupees } from "./format";

export interface ScholarshipItem {
  id: string;
  name: string;
  provider: string | null;
  /** CENTRAL, STATE, PRIVATE… as the server sends it. */
  level: string | null;
  stateName: string | null;
  amount: string | null;
  eligibility: string | null;
  /** ISO date of the last day to apply. */
  deadline: string | null;
  /** Official page (http/https only). */
  url: string | null;
  tags: string[];
}

type Raw = Record<string, unknown>;
const text = (...v: unknown[]) => { for (const x of v) if (typeof x === "string" && x.trim()) return x.trim(); return null; };
const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v > 0 ? v : null);
const list = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string" && x.trim().length > 0) : typeof v === "string" && v.trim() ? [v.trim()] : []);

function httpUrl(v: string | null) {
  if (!v) return null;
  try { const u = new URL(v); return u.protocol === "https:" || u.protocol === "http:" ? u.toString() : null; } catch { return null; }
}

function amountOf(r: Raw): string | null {
  const t = text(r.amountText, r.amountDescription, r.benefit, r.benefitText, r.awardText);
  if (t) return t;
  const max = num(r.maxAmountPaise) ?? num(r.amountPaise) ?? num(r.annualAmountPaise);
  const min = num(r.minAmountPaise);
  if (max && min && min < max) return `${rupees(min)} – ${rupees(max)}`;
  return max ? `Up to ${rupees(max)}` : null;
}

export function readScholarship(r: Raw): ScholarshipItem | null {
  const rawId = r.id ?? r.scholarshipId ?? r.code ?? r.slug;
  const id = typeof rawId === "string" || typeof rawId === "number" ? String(rawId) : null;
  const name = text(r.name, r.title, r.schemeName);
  if (!id || !name) return null;
  const level = text(r.level, r.scope, r.schemeLevel, r.type);
  return {
    id,
    name,
    provider: text(r.provider, r.providerName, r.ministry, r.department, r.agency, r.offeredBy),
    level: level ? level.toUpperCase() : null,
    stateName: text(r.stateName, r.state),
    amount: amountOf(r),
    eligibility: text(r.eligibility, r.eligibilitySummary, r.eligibilityText, r.description, r.summary),
    deadline: text(r.deadline, r.lastDate, r.applicationEndDate, r.applyBy, r.endDate, r.closesAt),
    url: httpUrl(text(r.url, r.applyUrl, r.officialUrl, r.portalUrl, r.link, r.website)),
    tags: [...new Set([...list(r.categories), ...list(r.category), ...list(r.educationLevels), ...list(r.educationLevel), ...list(r.gender)])].slice(0, 6),
  };
}

/** Null when the service can't be reached (the page says so instead of showing an empty catalog). */
export const getScholarships = cache(async (): Promise<ScholarshipItem[] | null> => {
  try {
    const raw = await backendFetch<unknown>("autofill", "/scholarships", { next: { revalidate: 3600, tags: ["scholarships"] } });
    const rows = Array.isArray(raw) ? raw : raw && typeof raw === "object" ? ((raw as Raw).items ?? (raw as Raw).content) : null;
    if (!Array.isArray(rows)) return [];
    return rows.flatMap((r) => (r && typeof r === "object" ? [readScholarship(r as Raw)].filter((x): x is ScholarshipItem => x !== null) : []));
  } catch {
    return null;
  }
});
