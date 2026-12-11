import { redirect } from "next/navigation";

/** Retired — superseded by the real, backend-wired CMS at /owner-dashboard/ops/content/home. */
export default function HomeCmsRedirect() {
  redirect("/owner-dashboard/ops/content/home");
}
