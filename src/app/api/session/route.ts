/**
 * GET /api/session: who is signed in, for client UI (the header's account button). Display data only, never tokens.
 * Read from the browser so the shared header stays static; reading cookies in the layout would make every page dynamic.
 */
import { NextResponse, type NextRequest } from "next/server";
import { getAccessToken, getSessionClaims, isSignedIn, saveSession } from "@/lib/backend/session";
import { readClaims } from "@/lib/backend/session-core";
import type { TokenResponse } from "@/lib/backend/types";

export const dynamic = "force-dynamic";

/**
 * POST /api/session: establishes a session from tokens the browser already
 * has (right now, only the Google OAuth callback page -- auth-service hands
 * tokens back in a URL fragment, which never reaches this server on its
 * own, so that page reads the fragment client-side and relays it here to
 * get them into httpOnly cookies). Never accepts credentials directly --
 * only an existing, already-issued token pair.
 */
export async function POST(req: NextRequest) {
  let body: unknown;
  try { body = await req.json(); } catch { return NextResponse.json({ message: "Invalid body" }, { status: 400 }); }
  const t = body as Partial<TokenResponse>;
  if (typeof t.access_token !== "string" || typeof t.refresh_token !== "string" || typeof t.expires_in !== "number") {
    return NextResponse.json({ message: "access_token, refresh_token and expires_in are required" }, { status: 400 });
  }
  await saveSession({ access_token: t.access_token, refresh_token: t.refresh_token, expires_in: t.expires_in });
  return new NextResponse(null, { status: 204 });
}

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
