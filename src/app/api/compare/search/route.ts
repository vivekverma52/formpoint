import { NextResponse, type NextRequest } from "next/server";
import { searchComparePicks } from "@/lib/compare-pool";

/**
 * The compare page's live college search: GET /api/compare/search?q=iit+bombay
 * Understands short forms (IIT, IIM, NIT, AIIMS…) and old city names, and puts ranked colleges first.
 */
export async function GET(req: NextRequest) {
  const q = (req.nextUrl.searchParams.get("q") ?? "").trim().slice(0, 80);
  if (q.length < 2) return NextResponse.json({ ok: true, items: [] });
  const result = await searchComparePicks(q);
  return NextResponse.json(result, { status: result.ok ? 200 : 502, headers: { "cache-control": "public, max-age=60, s-maxage=600" } });
}
