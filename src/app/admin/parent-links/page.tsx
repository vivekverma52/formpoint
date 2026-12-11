import { redirect } from "next/navigation";

/** Retired — moved to /owner-dashboard/ops/parent-links as part of the Phase 2 admin-surface consolidation. */
export default function ParentLinksRedirect() {
  redirect("/owner-dashboard/ops/parent-links");
}
