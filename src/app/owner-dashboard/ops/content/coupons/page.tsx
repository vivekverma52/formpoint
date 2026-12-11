import { ownerSession, opsGet } from "@/lib/superadmin";
import { replaceCouponCardsAction } from "../actions";
import { Flash, LoadError } from "../../ui";
import s from "../../ops.module.css";

export const metadata = { title: "Coupons" };

type SP = { searchParams: Promise<Record<string, string | string[] | undefined>> };
type CouponCard = {
  id: string; slug: string; shortLabel: string | null; name: string; city: string | null; logoPath: string | null;
  courses: string[]; couponCourses: string[]; sortOrder: number; active: boolean;
};

const SPARE_ROWS = 3;

export default async function CouponsPage({ searchParams }: SP) {
  const sp = await searchParams;
  const { token } = await ownerSession();
  const back = "/owner-dashboard/ops/content/coupons";
  const res = await opsGet<CouponCard[]>("autofill", "/admin/content/coupons", token);
  const existing = res.ok && Array.isArray(res.data) ? res.data : [];
  const rows = [
    ...existing,
    ...Array.from({ length: SPARE_ROWS }, () => ({
      id: "", slug: "", shortLabel: "", name: "", city: "", logoPath: "", courses: [] as string[], couponCourses: [] as string[], sortOrder: existing.length, active: false,
    })),
  ];

  return (
    <>
      <div className={s.title}><div><h1>Coupons</h1><p>Homepage "college forms with coupons" marketing cards.</p></div></div>
      <Flash sp={sp} />
      {!res.ok ? <LoadError message={res.message} /> : (
        <form action={replaceCouponCardsAction} className={s.form}>
          <input type="hidden" name="back" value={back} />
          <div className={s.rows}>
            {rows.map((r, i) => (
              <div key={i} className={s.rowItem}>
                <input name={`coupon[${i}].slug`} placeholder="Slug" defaultValue={r.slug} aria-label="Slug" style={{ width: 140 }} />
                <input name={`coupon[${i}].shortLabel`} placeholder="Short label" defaultValue={r.shortLabel ?? ""} aria-label="Short label" style={{ width: 100 }} />
                <input name={`coupon[${i}].name`} placeholder="Name" defaultValue={r.name} aria-label="Name" style={{ flex: 1 }} />
                <input name={`coupon[${i}].city`} placeholder="City" defaultValue={r.city ?? ""} aria-label="City" style={{ width: 120 }} />
                <input name={`coupon[${i}].logoPath`} placeholder="/logos/x.png" defaultValue={r.logoPath ?? ""} aria-label="Logo path" style={{ flex: 1 }} />
                <input name={`coupon[${i}].courses`} placeholder="Courses, comma-separated" defaultValue={r.courses.join(", ")} aria-label="Courses" style={{ flex: 1 }} />
                <input name={`coupon[${i}].couponCourses`} placeholder="Coupon courses, comma-separated" defaultValue={r.couponCourses.join(", ")} aria-label="Coupon courses" style={{ flex: 1 }} />
                <input name={`coupon[${i}].sortOrder`} type="number" defaultValue={r.sortOrder} aria-label="Sort order" style={{ width: 70 }} />
                <label style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 13 }}>
                  <input type="checkbox" name={`coupon[${i}].active`} defaultChecked={r.active} /> Active
                </label>
              </div>
            ))}
          </div>
          <button type="submit" className={s.btn}>Save</button>
        </form>
      )}
    </>
  );
}
