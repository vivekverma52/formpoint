import { redirect } from "next/navigation";

export default function VisitorsRedirect() {
  redirect("/owner-dashboard/ops/visitors");
}
