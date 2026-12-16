/**
 * Session primitives shared by middleware (edge) and server code. No Next APIs here, so both can use it.
 *
 * Tokens live ONLY in httpOnly cookies: browser JavaScript can never read them.
 *   fp_at  access token (JWT, ~15 min, from expires_in)
 *   fp_rt  refresh token (opaque, rotates on every refresh)
 */
import type { TokenClaims, TokenResponse } from "./types";

export const ACCESS_COOKIE = "fp_at";
export const REFRESH_COOKIE = "fp_rt";
/** Set on the request by middleware for /admin and /college-admin, read by app/layout.tsx via next/headers: a
 * console page renders none of the public site's chrome (header, footer, compare tray, visitor tracking). */
export const CONSOLE_HEADER = "x-fp-console";
/** The LLD doesn't state the refresh token's lifetime; the server rejects it when expired, so this is just an upper bound. */
const REFRESH_MAX_AGE = 60 * 60 * 24 * 30;

export interface CookieSpec { name: string; value: string; options: { httpOnly: true; secure: boolean; sameSite: "lax"; path: "/"; maxAge: number } }

const base = (maxAge: number) => ({ httpOnly: true as const, secure: process.env.NODE_ENV === "production", sameSite: "lax" as const, path: "/" as const, maxAge });

export function sessionCookies(t: TokenResponse): CookieSpec[] {
  return [
    // Expire the access cookie a little early so we refresh before the server starts rejecting it.
    { name: ACCESS_COOKIE, value: t.access_token, options: base(Math.max(60, t.expires_in - 30)) },
    { name: REFRESH_COOKIE, value: t.refresh_token, options: base(REFRESH_MAX_AGE) },
  ];
}

/** Where to go after Google sign-in: set before leaving for auth-service, read once by POST /api/session. */
export const GOOGLE_NEXT_COOKIE = "fp_gnext";
export function googleNextCookie(next: string) {
  return { value: next, options: { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax" as const, path: "/api/session", maxAge: 600 } };
}

/** Seconds until a JWT expires, from its exp claim (null if it has none). */
export function secondsLeft(jwt: string): number | null {
  const exp = readClaims(jwt)?.exp;
  return typeof exp === "number" ? Math.floor(exp - Date.now() / 1000) : null;
}

export function clearedCookies(): CookieSpec[] {
  return [ACCESS_COOKIE, REFRESH_COOKIE].map((name) => ({ name, value: "", options: base(0) }));
}

/** Decodes the JWT payload for DISPLAY only (name, roles for menus). Never used for authorisation. */
export function readClaims(jwt: string | undefined | null): TokenClaims | null {
  if (!jwt) return null;
  try {
    const part = jwt.split(".")[1];
    if (!part) return null;
    const binary = atob(part.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(part.length / 4) * 4, "="));
    const json = new TextDecoder().decode(Uint8Array.from(binary, (ch) => ch.charCodeAt(0)));
    return JSON.parse(json) as TokenClaims;
  } catch {
    return null;
  }
}

/** Where a signed-in visitor lands with no explicit `next`: a platform admin goes to the staff console, an
 * institution-scoped admin to their own college console, everyone else to their account. Display routing
 * only — every service still enforces the real role check independently. */
export function defaultLanding(claims: TokenClaims | null): string {
  const roles = claims?.roles ?? [];
  if (roles.some((r) => ["OPS", "DATA_TEAM", "SUPER_ADMIN"].includes(r))) return "/admin";
  if (claims?.scopedRoles?.some((r) => ["COLLEGE_ADMIN", "COLLEGE_STAFF"].includes(r.role))) return "/college-admin";
  return "/account";
}

/** Exchanges a refresh token for a new pair (the refresh token rotates). Null if it was rejected or auth is unreachable. */
export async function refreshTokens(refreshToken: string): Promise<TokenResponse | null> {
  const authBase = process.env.AUTH_API_URL?.replace(/\/+$/, "");
  if (!authBase) return null;
  try {
    const res = await fetch(`${authBase}/auth/refresh`, {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify({ refreshToken }),
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    return res.ok ? ((await res.json()) as TokenResponse) : null;
  } catch {
    return null;
  }
}
