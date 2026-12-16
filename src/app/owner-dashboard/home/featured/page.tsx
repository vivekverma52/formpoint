import { redirect } from "next/navigation";

/** Retired — superseded by the real, backend-wired CMS at /owner-dashboard/ops/content/featured. */
export default function FeaturedRedirect() {
  redirect("/owner-dashboard/ops/content/featured");
}
