import { redirect } from "next/navigation";

/** Retired — moved to /owner-dashboard/ops/reward-claims as part of the Phase 2 admin-surface consolidation. */
export default function RewardClaimsRedirect() {
  redirect("/owner-dashboard/ops/reward-claims");
}
