import { NextResponse, type NextRequest } from "next/server";
import { isIndexableSlug, seoSlug } from "@/lib/seo-paths";
import { COURSES, CITIES } from "@/lib/data/sample";
import { ACCESS_COOKIE, CONSOLE_HEADER, REFRESH_COOKIE, defaultLanding, readClaims, refreshTokens, secondsLeft, sessionCookies } from "@/lib/backend/session-core";
import type { CourseKey } from "@/lib/types";

/** Pages that need a signed-in user. */
const PROTECTED = [
  "/account", "/profile", "/admin", "/owner-dashboard", "/applications", "/wallet", "/notifications",
  "/college-admin", "/college/dashboard", "/consultant",
];
/** Pages a signed-in user shouldn't see (they go straight to their account instead). */
const GUEST_ONLY = ["/login", "/register"];
/** Student self-service pages: every account gets a STUDENT role at registration, so an institution- or
 * platform-scoped admin's token still carries it too — these pages would otherwise still render for them
 * (an empty "fill your profile" flow that doesn't apply), so they're bounced to their own console instead. */
const STUDENT_ONLY = ["/account", "/profile", "/wallet"];
const PLATFORM_ADMIN_ROLES = ["OPS", "DATA_TEAM", "SUPER_ADMIN"];
const COLLEGE_ADMIN_ROLES = ["COLLEGE_ADMIN", "COLLEGE_STAFF"];
/** A console page (staff/college-admin dashboard) wants none of the public site's own chrome — header, footer,
 * compare tray, visitor tracking are all marketing/student concepts. The root layout can't read the current
 * pathname directly (it wraps every route), so this header flags it instead: set here, read via next/headers
 * in app/layout.tsx. See https://nextjs.org/docs/app/building-your-application/routing/middleware#setting-headers
 * for the pattern — req.headers must be mutated before any NextResponse.next({ request: { headers: req.headers } }). */
const CONSOLE_PATHS = ["/admin", "/college-admin", "/college/dashboard", "/consultant"];

const matches = (path: string, list: string[]) => list.some((p) => path === p || path.startsWith(`${p}/`));

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (pathname === "/colleges") return canonicalListing(req);
  if (matches(pathname, CONSOLE_PATHS)) req.headers.set(CONSOLE_HEADER, "1");
  if (matches(pathname, PROTECTED)) {
    const res = await requireSession(req);
    if (res.status !== 307 && matches(pathname, STUDENT_ONLY)) {
      // requireSession may have refreshed the access cookie; read it back off req.cookies, which it updates in place.
      const claims = readClaims(req.cookies.get(ACCESS_COOKIE)?.value);
      const roles = claims?.roles ?? [];
      if (roles.some((r) => [...PLATFORM_ADMIN_ROLES, ...COLLEGE_ADMIN_ROLES].includes(r))) {
        const url = req.nextUrl.clone();
        url.pathname = defaultLanding(claims);
        url.search = "";
        return NextResponse.redirect(url);
      }
    }
    return res;
  }
  // Google's return page must run even when already signed in: a redirect would carry the #tokens along.
  if (pathname === "/login/google") return NextResponse.next();
  if (matches(pathname, GUEST_ONLY) && req.cookies.get(REFRESH_COOKIE)) {
    const next = req.nextUrl.searchParams.get("next");
    const url = req.nextUrl.clone();
    url.pathname = next && next.startsWith("/") && !next.startsWith("//") ? next : defaultLanding(readClaims(req.cookies.get(ACCESS_COOKIE)?.value));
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
  // { request: { headers: req.headers } }, not a bare next(): carries forward the console-page marker (and
  // any other request header) set earlier in middleware() into the Server Component render.
  if (at && (left === null || left > 60)) return NextResponse.next({ request: { headers: req.headers } });

  const rt = req.cookies.get(REFRESH_COOKIE)?.value;
  const tokens = rt ? await refreshTokens(rt) : null;
  if (!tokens && at && left !== null && left > 0) return NextResponse.next({ request: { headers: req.headers } }); // refresh failed, but the token still works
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
