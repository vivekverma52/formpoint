import { redirect } from "next/navigation";

/** Retired — superseded by the real, backend-wired CMS at /owner-dashboard/ops/content/categories. */
export default function CategoriesRedirect() {
  redirect("/owner-dashboard/ops/content/categories");
}
