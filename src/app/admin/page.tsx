import { redirect } from "next/navigation";

/** The old /admin console is retired — Phase 2 consolidated all real admin logic into /owner-dashboard/ops. */
export default function AdminDashboardRedirect() {
  redirect("/owner-dashboard/ops");
}
