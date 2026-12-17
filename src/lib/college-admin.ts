/**
 * College-admin portal data access (COLLEGE_ADMIN / COLLEGE_STAFF). Unlike the superadmin console, there's no
 * single fixed "forbidden" gate here — every signed-in account can reach /college-admin/register, but the rest
 * of the portal only renders once the account holds an INSTITUTION-scoped role, and every call after that is
 * still scoped to that one institution (the services enforce it independently; this layer just drives the UI).
 */
import "server-only";
import { cache } from "react";
import { ApiError, backendFetch, backendUpload, type Service } from "./backend/services";
import { getAccessToken, getSessionClaims } from "./backend/session";

export const COLLEGE_ROLES = ["COLLEGE_ADMIN", "COLLEGE_STAFF"];

/**
 * The signed-in account's token, plus the one institution it's scoped to (from the token's own scopedRoles
 * claim, never a separate lookup) — null if this account has no COLLEGE_ADMIN/STAFF grant yet, which is the
 * normal state for someone who's self-registered a college but isn't approved, or hasn't registered one at all.
 */
export async function collegeAdminSession(): Promise<{ token: string | null; institutionId: string | null }> {
  const token = await getAccessToken();
  if (!token) return { token: null, institutionId: null };
  const claims = await getSessionClaims();
  const scoped = claims?.scopedRoles?.find((r) => COLLEGE_ROLES.includes(r.role) && r.scopeType === "INSTITUTION");
  return { token, institutionId: scoped?.scopeId ?? null };
}

export type CollegeAdminResult<T> = { ok: true; data: T } | { ok: false; status: number; message: string };

/** GET for a college-admin page. Never throws: pages render the error state themselves. */
export async function collegeAdminGet<T>(service: Service, path: string, token: string | null): Promise<CollegeAdminResult<T>> {
  try {
    return { ok: true, data: await backendFetch<T>(service, path, { token }) };
  } catch (e) {
    if (e instanceof ApiError) return { ok: false, status: e.status, message: e.status === 403 ? "You don't have permission to view this." : e.message };
    return { ok: false, status: 0, message: "The service couldn't be reached." };
  }
}

/**
 * The portal's own college record (GET /colleges/{id}), cached per request so the layout's sidebar card and
 * the page reuse one call.
 */
export const getCollegeAdminProfile = cache((institutionId: string, token: string | null) =>
  collegeAdminGet<Record<string, unknown>>("autofill", `/colleges/${institutionId}`, token));

/** POST/PUT/DELETE for a college-admin page's own server actions — same never-throw contract, callers decide what to show. */
export async function collegeAdminMutate<T>(service: Service, path: string, init: { method?: string; body?: unknown }, token: string | null): Promise<CollegeAdminResult<T>> {
  try {
    return { ok: true, data: await backendFetch<T>(service, path, { ...init, token }) };
  } catch (e) {
    if (e instanceof ApiError) return { ok: false, status: e.status, message: e.status === 403 ? "You don't have permission to do that." : e.message };
    return { ok: false, status: 0, message: "The service couldn't be reached." };
  }
}

/** Multipart upload (college media) — same never-throw contract as collegeAdminMutate. */
export async function collegeAdminUpload<T>(service: Service, path: string, form: FormData, token: string | null): Promise<CollegeAdminResult<T>> {
  try {
    return { ok: true, data: await backendUpload<T>(service, path, form, token) };
  } catch (e) {
    if (e instanceof ApiError) return { ok: false, status: e.status, message: e.status === 403 ? "You don't have permission to do that." : e.message };
    return { ok: false, status: 0, message: "The service couldn't be reached." };
  }
}

/** Builds a query string, dropping empty values. */
export function qs(params: Record<string, string | number | undefined | null>) {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null && v !== "") sp.set(k, String(v));
  const s = sp.toString();
  return s ? `?${s}` : "";
}
