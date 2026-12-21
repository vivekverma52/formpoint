import { NextResponse } from "next/server";
import { getLiveForms } from "@/lib/forms";

export const dynamic = "force-dynamic";

/**
 * GET /api/forms: the forms board's current data, polled once a minute by open pages (see LiveForms).
 * Returns { items, asOf, now }; `asOf` is when the backend last answered, null if it hasn't since this server started.
 */
export async function GET() {
  return NextResponse.json(await getLiveForms(), { headers: { "cache-control": "no-store" } });
}
