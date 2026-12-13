/**
 * GET /api/session/progress → { percent } : the signed-in student's profile completion, for the header's
 * "My account" ring. { percent: null } when signed out or the profile service can't be read.
 */
import { NextResponse } from "next/server";
import { getAccessToken } from "@/lib/backend/session";
import { completeness, getProfile } from "@/lib/profile";

export const dynamic = "force-dynamic";

export async function GET() {
  const headers = { "cache-control": "no-store" };
  const token = await getAccessToken({ refresh: true });
  if (!token) return NextResponse.json({ percent: null }, { headers });
  try {
    return NextResponse.json({ percent: completeness(await getProfile(token)).percent }, { headers });
  } catch {
    return NextResponse.json({ percent: null }, { headers });
  }
}
