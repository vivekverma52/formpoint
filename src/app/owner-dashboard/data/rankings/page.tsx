import { redirect } from "next/navigation";

/**
 * Retired -- this used to be a single cross-college, cross-agency mock table (NIRF/India
 * Today/The Week/Outlook). Rankings are now entered per college against the real backend
 * (college.accreditation, all six agencies), on each college's own detail page.
 */
export default function RankingsRedirect() {
  redirect("/owner-dashboard/ops/colleges");
}
