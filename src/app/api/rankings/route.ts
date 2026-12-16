import { NextResponse, type NextRequest } from "next/server";
import { getRankings, parseRankingsQuery } from "@/lib/rankings-live";

/**
 * Same-origin proxy for the home rankings table: GET /api/rankings?stream=&state=&ownership=&type=&course=&body=&page=&size=
 * Validates the filters, calls autofill-service's public GET /colleges/rankings and returns
 * { ok: true, items, hasNext } or { ok: false, reason }.
 */
export async function GET(req: NextRequest) {
  const q = parseRankingsQuery(Object.fromEntries(req.nextUrl.searchParams));
  const result = await getRankings(q);
  return NextResponse.json(result, {
    status: result.ok || result.reason === "empty" ? 200 : 502,
    headers: { "cache-control": "public, max-age=60, s-maxage=300, stale-while-revalidate=600" },
  });
}
