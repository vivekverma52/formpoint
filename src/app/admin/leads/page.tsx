import { redirect } from "next/navigation";

export default function LeadsRedirect() {
  redirect("/owner-dashboard/ops/leads");
}
