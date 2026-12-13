import { redirect } from "next/navigation";

type SP = { searchParams: Promise<Record<string, string | string[] | undefined>> };

/** Retired — moved to /owner-dashboard/ops/coverage-gaps as part of the Phase 2 admin-surface consolidation. */
export default async function CoverageGapsRedirect({ searchParams }: SP) {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(await searchParams)) if (typeof v === "string") sp.set(k, v);
  const q = sp.toString();
  redirect(`/owner-dashboard/ops/coverage-gaps${q ? `?${q}` : ""}`);
}
