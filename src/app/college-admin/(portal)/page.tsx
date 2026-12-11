import Link from "next/link";
import { collegeAdminGet, collegeAdminSession } from "@/lib/college-admin";
import { Facts, LoadError } from "../ui";
import s from "../college-admin.module.css";

export const metadata = { title: "Dashboard" };

/** GET /colleges/{id} (public detail, safe here since this layout only renders once the college is PUBLISHED) + quick counts from the admin list endpoints. */
export default async function CollegeAdminDashboard() {
  const { token, institutionId } = await collegeAdminSession();
  const id = institutionId as string; // layout.tsx already redirected/empty-stated when this is null

  const [profile, courses, offers, coupons, applicants] = await Promise.all([
    collegeAdminGet<Record<string, unknown>>("autofill", `/colleges/${id}`, token),
    collegeAdminGet<unknown[]>("autofill", `/colleges/${id}/courses`, token),
    collegeAdminGet<unknown[]>("autofill", `/colleges/${id}/offers`, token),
    collegeAdminGet<unknown[]>("autofill", `/colleges/${id}/coupons`, token),
    collegeAdminGet<unknown[]>("payment", `/colleges/${id}/applicants?limit=1`, token),
  ]);

  return (
    <>
      <div className={s.title}><div><h1>{profile.ok ? String(profile.data.name ?? "Your college") : "Dashboard"}</h1><p>Your own institution — only you and your staff can see or edit this.</p></div></div>

      <div className={s.tiles}>
        <Link href="/college-admin/courses" className={s.tile}><b>{courses.ok ? courses.data.length : "—"}</b><span>Courses</span></Link>
        <Link href="/college-admin/offers" className={s.tile}><b>{offers.ok ? offers.data.length : "—"}</b><span>Active offers</span></Link>
        <Link href="/college-admin/coupons" className={s.tile}><b>{coupons.ok ? coupons.data.length : "—"}</b><span>Coupons</span></Link>
        <Link href="/college-admin/applicants" className={s.tile}><b>{applicants.ok ? "View" : "—"}</b><span>Applicants</span></Link>
      </div>

      <div className={s.card}>
        <h2>Profile</h2>
        {!profile.ok ? <LoadError message={profile.message} /> : <Facts data={profile.data} />}
        <div><Link href="/college-admin/profile" className={s.rowLink}>Edit profile →</Link></div>
      </div>
    </>
  );
}
