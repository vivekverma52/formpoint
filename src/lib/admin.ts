/**
 * Admin console data access (OPS / DATA_TEAM / SUPER_ADMIN). Every call carries the signed-in admin's token;
 * the services enforce roles, this layer only hides the console from people who clearly aren't admins.
 */
import "server-only";
import { redirect } from "next/navigation";
import { ApiError, backendFetch, type Service } from "./backend/services";
import { getAccessToken, getSessionClaims } from "./backend/session";

export const ADMIN_ROLES = ["OPS", "DATA_TEAM", "SUPER_ADMIN"];
export const ASSIGNABLE_ROLES = ["STUDENT", "PARENT", "CONSULTANT", "CONSULTANT_MANAGER", "COLLEGE_ADMIN", "COLLEGE_STAFF", "OPS", "DATA_TEAM", "SUPER_ADMIN"];

/**
 * Token for an admin page, or redirect to sign-in. `forbidden` is true only when the token lists roles and none
 * is an admin role (if the token carries no roles claim we let the service decide, and show its 403).
 */
export async function adminSession(): Promise<{ token: string; forbidden: boolean }> {
  const token = await getAccessToken();
  if (!token) redirect("/login?next=/admin");
  const roles = (await getSessionClaims())?.roles;
  const forbidden = Array.isArray(roles) && roles.length > 0 && !roles.some((r) => ADMIN_ROLES.includes(r));
  return { token, forbidden };
}

export type AdminResult<T> = { ok: true; data: T } | { ok: false; status: number; message: string };

/** GET for an admin page. Never throws: pages render the error state themselves. */
export async function adminGet<T>(service: Service, path: string, token: string): Promise<AdminResult<T>> {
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
