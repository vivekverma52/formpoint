/**
 * Role-gated dashboard access (College Dashboard, Consultant Dashboard). Reads the caller's scoped roles from
 * auth-service's GET /account/me (AccountProfile#scopedRoles — additive, see lib/backend/types.ts) and decides
 * whether they may see a given dashboard. Never trusts the JWT's own claims for authorisation, only for display:
 * the owning service re-checks the real role on every call this triggers.
 */
import "server-only";
import { redirect } from "next/navigation";
import { ApiError, backendFetch } from "./backend/services";
import { getAccessToken } from "./backend/session";
import type { AccountMe, RoleAssignment } from "./backend/types";

export type RoleGateResult =
  | { ok: true; token: string; me: AccountMe; scopes: RoleAssignment[] }
  | { ok: false; reason: "forbidden"; me: AccountMe }
  | { ok: false; reason: "unavailable" };

/**
 * Requires a signed-in session (redirecting to /login otherwise, same as /profile and /account) and at least one
 * `role` scope on the account. `scopes` holds every matching RoleAssignment, so a caller with more than one
 * scoped institution (or just more than one assignment of the same role) can be offered a choice.
 */
export async function requireRole(role: string, loginNext: string): Promise<RoleGateResult> {
  const token = await getAccessToken();
  if (!token) redirect(`/login?next=${encodeURIComponent(loginNext)}`);

  let me: AccountMe;
  try {
    me = await backendFetch<AccountMe>("auth", "/account/me", { token });
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) redirect(`/login?next=${encodeURIComponent(loginNext)}`);
    return { ok: false, reason: "unavailable" };
  }

  const scopes = (me.scopedRoles ?? []).filter((r) => r.role === role);
  if (!scopes.length) return { ok: false, reason: "forbidden", me };
  return { ok: true, token, me, scopes };
}
