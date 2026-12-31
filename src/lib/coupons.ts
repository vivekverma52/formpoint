import "server-only";
import { getCouponColleges } from "./api";
import { getPartnerColleges } from "./directory";
import type { PartnerCollegeSummary } from "./backend/types";
import { COUPON_COLLEGES, type CouponCollege } from "./data/sample";

const inr = (rupees: number) => `₹${Math.round(rupees).toLocaleString("en-IN")}`;

/** "10% off, up to ₹2,000" or "₹1,500 off". Flat values are rupees, as the owner's offer form takes them. */
function discountLabel(c: PartnerCollegeSummary["coupons"][number]): string {
  if (c.discountType === "PERCENT") {
    const cap = c.maxDiscountPaise ? `, up to ${inr(c.maxDiscountPaise / 100)}` : "";
    return `${+c.discountValue.toFixed(2)}% off${cap}`;
  }
  return `${inr(c.discountValue)} off`;
}

/** A real partner college with at least one live, redeemable coupon -- GET /colleges/partners. */
function toCouponCollege(c: PartnerCollegeSummary): CouponCollege {
  const discounts: Record<string, string> = {};
  for (const cp of c.coupons) {
    const course = cp.courseName ?? "All courses";
    discounts[course] ??= discountLabel(cp);
  }
  const courseNames = Object.keys(discounts);
  return {
    id: c.id, slug: c.slug, name: c.name, city: c.stateName ?? "",
    short: c.shortName || c.name.split(" ").map((w) => w[0]).join("").slice(0, 6).toUpperCase(),
    logo: `/logos/${c.slug}.png`,
    courses: courseNames, couponCourses: courseNames, discounts,
  };
}

/**
 * Every college with a coupon, for the home tickets and the /coupons page: real partner colleges when the backend
 * has any, else the CMS list, else the sample list.
 */
export async function getCouponList(limit = 60): Promise<CouponCollege[]> {
  const [partners, cms] = await Promise.all([getPartnerColleges(limit), getCouponColleges()]);
  if (partners.length) return partners.map(toCouponCollege);
  return cms.length ? cms : COUPON_COLLEGES;
}
