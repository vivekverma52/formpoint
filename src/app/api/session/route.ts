/**
 * GET /api/session: who is signed in, for client UI (the header's account button). Display data only, never tokens.
 * Read from the browser so the shared header stays static; reading cookies in the layout would make every page dynamic.
 */
import { NextResponse } from "next/server";
import { getAccessToken, getSessionClaims, isSignedIn } from "@/lib/backend/session";
import { readClaims } from "@/lib/backend/session-core";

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
