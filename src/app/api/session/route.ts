/**
 * GET /api/session: who is signed in, for client UI (the header's account button). Display data only, never tokens.
 * Read from the browser so the shared header stays static; reading cookies in the layout would make every page dynamic.
 *
 * POST /api/session: finish Google sign-in. /login/google reads the tokens auth-service put in the URL fragment
 * and posts them here; they are checked with auth-service and kept in the httpOnly cookies, never in browser storage.
 */
import { NextResponse, type NextRequest } from "next/server";
import { safeNext } from "@/lib/backend/next-path";
import { ApiError, backendFetch } from "@/lib/backend/services";
import { getAccessToken, getSessionClaims, isSignedIn, saveSession } from "@/lib/backend/session";
import { GOOGLE_NEXT_COOKIE, defaultLanding, readClaims, secondsLeft } from "@/lib/backend/session-core";
import { linkVisitor } from "@/lib/visitor-server";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await isSignedIn())) return NextResponse.json({ signedIn: false });
  // Renews the access cookie from the refresh cookie if it has expired.
  const token = await getAccessToken({ refresh: true });
  if (!token) return NextResponse.json({ signedIn: false });
  const claims = readClaims(token) ?? (await getSessionClaims());
  const name = typeof claims?.name === "string" ? claims.name : typeof claims?.displayName === "string" ? claims.displayName : null;
  return NextResponse.json(
    { signedIn: true, name, email: claims?.email ?? null, roles: claims?.roles ?? [] },
    { headers: { "cache-control": "no-store" } },
  );
}

const str = (v: unknown) => (typeof v === "string" && v.length > 0 && v.length < 8192 ? v : null);

export async function POST(req: NextRequest) {
  // Same-site JSON only: stops another site from signing a visitor in to the attacker's account (login CSRF).
  // Compare hosts, not req.nextUrl.origin: behind Netlify's proxy that is the function's internal URL, not formpoint.in.
  const origin = req.headers.get("origin");
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  let originHost: string | null = null;
  try { originHost = origin ? new URL(origin).host : null; } catch { /* malformed Origin: rejected below */ }
  if (!originHost || !host || originHost !== host || !req.headers.get("content-type")?.includes("application/json")) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  // The fragment's key names aren't in the reference; accept snake_case (TokenResponse) and camelCase.
  const access = str(body?.access_token ?? body?.accessToken);
  const refresh = str(body?.refresh_token ?? body?.refreshToken);
  if (!access || !refresh) return NextResponse.json({ message: "Missing tokens" }, { status: 400 });

  // auth-service verifies the signature: a token it didn't issue is rejected here.
  try {
    await backendFetch("auth", "/account/me", { token: access });
  } catch (e) {
    const status = e instanceof ApiError && e.status >= 500 ? 503 : 401;
    return NextResponse.json({ message: "Sign-in could not be verified" }, { status });
  }

  const given = Number(body?.expires_in ?? body?.expiresIn);
  const expires_in = Number.isFinite(given) && given > 0 ? given : (secondsLeft(access) ?? 900);
  await saveSession({ access_token: access, refresh_token: refresh, expires_in });
  await linkVisitor(access);

  // "/" means no explicit next was requested before leaving for Google, so route by role instead (same
  // convention as the email/password login action).
  const requested = safeNext(req.cookies.get(GOOGLE_NEXT_COOKIE)?.value ?? null);
  const next = requested !== "/" ? requested : defaultLanding(readClaims(access));
  const res = NextResponse.json({ next }, { headers: { "cache-control": "no-store" } });
  res.cookies.delete({ name: GOOGLE_NEXT_COOKIE, path: "/api/session" });
  return res;
}
