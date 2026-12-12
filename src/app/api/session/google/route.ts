/**
 * GET /api/session/google?next=/path: start Google sign-in.
 *
 * auth-service runs the whole OAuth flow (Microservices Reference, GoogleAuthController):
 *   1. here: remember `next` in a short-lived httpOnly cookie, send the visitor to auth-service
 *      GET /auth/google/login?from=web (it allowlists `from` and round-trips it through the OAuth state)
 *   2. auth-service → Google consent → auth-service GET /auth/google/callback (finds or creates the account)
 *   3. auth-service sends the visitor to the site's web return URL with the tokens in the URL fragment;
 *      that URL must be <site>/login/google, which hands them to POST /api/session (httpOnly cookies)
 * The Google client id and secret live only in auth-service.
 */
import { NextResponse, type NextRequest } from "next/server";
import { safeNext } from "@/lib/backend/next-path";
import { GOOGLE_NEXT_COOKIE, googleNextCookie } from "@/lib/backend/session-core";

export const dynamic = "force-dynamic";

/** The browser is redirected to auth-service, so this must be its public address (AUTH_API_URL may be internal). */
const publicAuthUrl = () => (process.env.AUTH_PUBLIC_URL || process.env.AUTH_API_URL || "").replace(/\/+$/, "");

export function GET(req: NextRequest) {
  const next = safeNext(req.nextUrl.searchParams.get("next"));
  const auth = publicAuthUrl();
  if (!auth) {
    const back = new URL("/login", req.nextUrl.origin);
    back.searchParams.set("error", "google_unavailable");
    if (next !== "/") back.searchParams.set("next", next);
    return NextResponse.redirect(back);
  }
  const res = NextResponse.redirect(`${auth}/auth/google/login?from=web`);
  const { value, options } = googleNextCookie(next);
  res.cookies.set(GOOGLE_NEXT_COOKIE, value, options);
  return res;
}
