import { redirect } from "next/navigation";

/**
 * Retired — superseded by the real, backend-wired CMS. This page used to cover both exam
 * teasers and deadlines in two tabs; those are now separate real pages (deadlines has its own
 * route at /owner-dashboard/ops/content/deadlines), so this redirects to the exam-teasers half.
 */
export default function ExamsRedirect() {
  redirect("/owner-dashboard/ops/content/exam-teasers");
}
