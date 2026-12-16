import { redirect } from "next/navigation";

/** Retired — superseded by the real, backend-wired CMS (content.predictor_config/predictor_category_relax/predictor_jee_curve). */
export default function PredictorRedirect() {
  redirect("/owner-dashboard/ops/content/predictor");
}
