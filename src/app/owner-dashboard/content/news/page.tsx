import { redirect } from "next/navigation";

/** Retired — superseded by the real, backend-wired CMS at /owner-dashboard/ops/content/news. */
export default function NewsRedirect() {
  redirect("/owner-dashboard/ops/content/news");
}
