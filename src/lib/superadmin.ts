/**
 * Super Admin / owner dashboard session helpers.
 *
 * Audit response (COMMERCE_BUILD_PLAN.md-equivalent for this repo): auth used to be skipped here entirely so
 * the UI could be demoed with dummy data — "wire SUPER_ADMIN checks back when APIs land" was this file's own
 * TODO. Phase 2 is exactly that moment: real OPS/DATA_TEAM/SUPER_ADMIN actions (college approvals, contracts,
 * account/claim/disclosure/notice review) now live under /owner-dashboard, so a signed-out or non-admin visitor
 * reaching this shell is no longer a cosmetic gap. Same role set and same "forbidden only if roles are present
 * and none match" posture as /admin's own adminSession — this audience and that one are the same people.
 */
import "server-only";
import { redirect } from "next/navigation";
import { ADMIN_ROLES } from "./admin";
import { ApiError, backendFetch, type Service } from "./backend/services";
import { getAccessToken, getSessionClaims } from "./backend/session";
import { dummyProfile } from "@/components/superadmin/dummy-data";

export interface ShellUserInfo { name: string; email: string; role: string }

export type OpsResult<T> = { ok: true; data: T } | { ok: false; status: number; message: string };

/** GET for an ops page under /owner-dashboard. Never throws: pages render the error state themselves. */
export async function opsGet<T>(service: Service, path: string, token: string): Promise<OpsResult<T>> {
  try {
    return { ok: true, data: await backendFetch<T>(service, path, { token }) };
  } catch (e) {
    if (e instanceof ApiError) return { ok: false, status: e.status, message: e.status === 403 ? "You don't have permission to view this." : e.message };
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

export async function ownerSession(): Promise<{ token: string; forbidden: boolean; user: ShellUserInfo }> {
  const token = await getAccessToken();
  if (!token) redirect("/login?next=/owner-dashboard");
  const claims = await getSessionClaims();
  const roles = claims?.roles;
  const forbidden = Array.isArray(roles) && roles.length > 0 && !roles.some((r) => ADMIN_ROLES.includes(r));

  const email = claims?.email ?? "owner@formpoint.in";
  const name =
    (typeof claims?.name === "string" && claims.name) ||
    (claims?.email ? email.split("@")[0]?.replace(/[._]/g, " ") : null) ||
    dummyProfile.name;
  const role = roles?.includes("SUPER_ADMIN") ? "Super Admin" : roles?.includes("DATA_TEAM") ? "Data Team" : "Ops";

  return {
    token,
    forbidden,
    user: { name: String(name).replace(/\b\w/g, (c) => c.toUpperCase()), email, role },
  };
}
