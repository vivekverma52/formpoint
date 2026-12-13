/**
 * Server-side session helpers for server actions and route handlers (they can set cookies).
 * Server components can read the session but not refresh it; middleware refreshes for protected pages.
 */
import "server-only";
import { cookies } from "next/headers";
import { ACCESS_COOKIE, REFRESH_COOKIE, clearedCookies, readClaims, refreshTokens, secondsLeft, sessionCookies } from "./session-core";
import type { TokenClaims, TokenResponse } from "./types";

export async function saveSession(tokens: TokenResponse) {
  const jar = await cookies();
  for (const c of sessionCookies(tokens)) jar.set(c.name, c.value, c.options);
}

export async function clearSession() {
  const jar = await cookies();
  for (const c of clearedCookies()) jar.set(c.name, c.value, c.options);
}

export async function getRefreshToken(): Promise<string | null> {
  return (await cookies()).get(REFRESH_COOKIE)?.value ?? null;
}

/**
 * Current access token. With `refresh: true` (actions and route handlers only), a missing access cookie, or one
 * whose JWT has expired or expires within 60s, is renewed from the refresh cookie; a rejected refresh clears the
 * session (unless the current token still works, which is then returned as is).
 */
export async function getAccessToken({ refresh = false } = {}): Promise<string | null> {
  const jar = await cookies();
  const at = jar.get(ACCESS_COOKIE)?.value;
  if (!refresh) return at ?? null;
  const left = at ? secondsLeft(at) : null;
  if (at && (left === null || left > 60)) return at;
  const rt = jar.get(REFRESH_COOKIE)?.value;
  if (!rt) return at ?? null;
  const next = await refreshTokens(rt);
  if (!next) {
    if (at && left !== null && left > 0) return at;
    await clearSession();
    return null;
  }
  await saveSession(next);
  return next.access_token;
}

/** Who is signed in, from the access token's claims (display only). Null when signed out. */
export async function getSessionClaims(): Promise<TokenClaims | null> {
  return readClaims((await cookies()).get(ACCESS_COOKIE)?.value);
}

export async function isSignedIn(): Promise<boolean> {
  const jar = await cookies();
  return Boolean(jar.get(ACCESS_COOKIE)?.value || jar.get(REFRESH_COOKIE)?.value);
}
