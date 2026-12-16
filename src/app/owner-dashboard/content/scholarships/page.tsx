import { redirect } from "next/navigation";

/**
 * Retired — superseded by the real, backend-wired CMS at
 * /owner-dashboard/ops/content/scholarship-teasers (homepage scholarship teaser cards —
 * distinct from the separate government scholarship catalog at /owner-dashboard/ops/scholarships-govt).
 */
export default function ScholarshipsRedirect() {
  redirect("/owner-dashboard/ops/content/scholarship-teasers");
}
