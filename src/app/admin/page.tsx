import { redirect } from "next/navigation";

/** Retired — Super Admin console is the live ops surface. */
export default function AdminDashboardRedirect() {
  redirect("/owner-dashboard/ops");
}
