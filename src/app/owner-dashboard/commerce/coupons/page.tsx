import { redirect } from "next/navigation";

/** Retired — superseded by the real, backend-wired CMS (content.coupon_card). */
export default function CouponsRedirect() {
  redirect("/owner-dashboard/ops/content/coupons");
}
