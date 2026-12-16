import { redirect } from "next/navigation";

/**
 * Retired -- superseded by a real admin page over crm.contact_capture (Phase 7, admin-page-
 * only scope: no consumer-facing capture widget exists yet, so this triages whatever the
 * existing /visitors/contact-capture endpoint already has, short of full crm.lead promotion).
 */
export default function LeadsRedirect() {
  redirect("/owner-dashboard/ops/leads");
}
