import { redirect } from "next/navigation";

/** Onboarding now opens in the shared right drawer on the colleges page. */
export default function OnboardCollegeRedirect() {
  redirect("/owner-dashboard/colleges");
}
