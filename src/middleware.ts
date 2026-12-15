import { NextResponse, type NextRequest } from "next/server";
import { isIndexableSlug, seoSlug } from "@/lib/seo-paths";
import { COURSES, CITIES } from "@/lib/data/sample";
import { ACCESS_COOKIE, REFRESH_COOKIE, refreshTokens, secondsLeft, sessionCookies } from "@/lib/backend/session-core";
import type { CourseKey } from "@/lib/types";

/** Pages that need a signed-in user. */
const PROTECTED = [
  "/account", "/profile", "/admin", "/owner-dashboard", "/applications", "/wallet", "/notifications",
  "/college-admin", "/college/dashboard", "/consultant",
];
/** Pages a signed-in user shouldn't see (they go straight to their account instead). */
const GUEST_ONLY = ["/login", "/register"];

const matches = (path: string, list: string[]) => list.some((p) => path === p || path.startsWith(`${p}/`));

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (pathname === "/colleges") return canonicalListing(req);
  if (matches(pathname, PROTECTED)) return requireSession(req);
  // Google's return page must run even when already signed in: a redirect would carry the #tokens along.
  if (pathname === "/login/google") return NextResponse.next();
  if (matches(pathname, GUEST_ONLY) && req.cookies.get(REFRESH_COOKIE)) {
    const next = req.nextUrl.searchParams.get("next");
    const url = req.nextUrl.clone();
    url.pathname = next && next.startsWith("/") && !next.startsWith("//") ? next : "/account";
    url.search = "";
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

/**
 * Protected pages: signed-out visitors go to /login?next=…; an expired access token is renewed from the
 * refresh cookie here (server components can't set cookies), and the new token is passed to this request too.
 */
async function requireSession(req: NextRequest) {
  // Keep a usable access token: renew when the cookie is missing, or its JWT has expired / expires within 60s
  // (the cookie can outlive the token, e.g. after a clock skew or a shorter server-side lifetime).
  const at = req.cookies.get(ACCESS_COOKIE)?.value;
  const left = at ? secondsLeft(at) : null;
  if (at && (left === null || left > 60)) return NextResponse.next();

  const rt = req.cookies.get(REFRESH_COOKIE)?.value;
  const tokens = rt ? await refreshTokens(rt) : null;
  if (!tokens && at && left !== null && left > 0) return NextResponse.next(); // refresh failed, but the token still works
  if (!tokens) {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.search = `?next=${encodeURIComponent(req.nextUrl.pathname + req.nextUrl.search)}`;
    const res = NextResponse.redirect(url);
    if (rt) { res.cookies.delete(REFRESH_COOKIE); res.cookies.delete(ACCESS_COOKIE); }
    return res;
  }

  const cookies = sessionCookies(tokens);
  for (const c of cookies) req.cookies.set(c.name, c.value); // visible to this request's server components
  const res = NextResponse.next({ request: { headers: req.headers } });
  for (const c of cookies) res.cookies.set(c.name, c.value, c.options); // saved in the browser
  return res;
}

/**
 * Canonicalises listing URLs with a real HTTP 308 before any rendering:
 *   /colleges?course=B.Tech            → /colleges/btech-colleges
 *   /colleges?course=MBA&city=Bengaluru → /colleges/mba-colleges-in-bengaluru  (only if that page is indexable)
 * Any other parameter (fee, sort, q, page…) keeps the user on /colleges, which is noindex.
 */
function canonicalListing(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const keys = [...searchParams.keys()];
  if (!keys.length || keys.some((k) => k !== "course" && k !== "city")) return NextResponse.next();

  const course = COURSES.find((c) => c.key === searchParams.get("course"))?.key as CourseKey | undefined;
  const city = searchParams.get("city") ?? undefined;
  if (!course || (city && !CITIES.some((c) => c.name === city))) return NextResponse.next();

  const slug = seoSlug({ course, city });
  if (!slug || !isIndexableSlug(slug)) return NextResponse.next();

  const url = req.nextUrl.clone();
  url.pathname = `/colleges/${slug}`;
  url.search = "";
  return NextResponse.redirect(url, 308);
}

export const config = { matcher: ["/colleges", "/account/:path*", "/profile/:path*", "/admin/:path*", "/owner-dashboard", "/owner-dashboard/:path*", "/applications/:path*", "/wallet/:path*", "/notifications/:path*", "/college-admin/:path*", "/college/dashboard/:path*", "/consultant/:path*", "/login", "/register"] };
