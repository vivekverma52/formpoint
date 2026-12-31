import type { Metadata } from "next";
import { Breadcrumbs, Container } from "@/components/ui";
import { ToolHero } from "@/components/tools/ToolHero";
import { CouponDirectory } from "@/components/coupons/CouponDirectory";
import { getCouponList } from "@/lib/coupons";
import s from "./coupons.module.css";

export const metadata: Metadata = {
  title: "College application forms with coupons",
  description: "Every college with an application coupon on FormPoint: search by name, filter by city and course, and apply with the discount already on your form.",
  alternates: { canonical: "/coupons" },
};

type Props = { searchParams: Promise<{ q?: string; city?: string; course?: string; sort?: string; page?: string }> };

/** "View all" from the home page's coupon tickets: the full list, with search and filters. */
export default async function CouponsPage({ searchParams }: Props) {
  const [sp, colleges] = await Promise.all([searchParams, getCouponList()]);
  return (
    <Container>
      <Breadcrumbs items={[{ name: "Home", href: "/" }, { name: "Coupons" }]} />
      <ToolHero title={<>College forms with <em>coupons</em></>} className={s.hero} />
      <CouponDirectory colleges={colleges} initial={{ q: sp.q ?? "", city: sp.city ?? "", course: sp.course ?? "", sort: sp.sort, page: sp.page }} />
    </Container>
  );
}
