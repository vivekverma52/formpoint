import type { Metadata } from "next";
import type { ReactNode } from "react";
import "@/styles/app.css";
import { ConsoleShell, type ConsoleNavGroup } from "@/components/console/ConsoleShell";
import { getMe } from "@/lib/account";
import { getSessionClaims } from "@/lib/backend/session";
import { collegeAdminSession, getCollegeAdminProfile } from "@/lib/college-admin";
import { NoCollegeYet } from "../NoCollegeYet";

export const metadata: Metadata = { title: { default: "College portal", template: "%s · College portal" }, robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const NAV: ConsoleNavGroup[] = [
  { items: [{ href: "/college-admin", label: "Dashboard", icon: "dashboard", exact: true }] },
  { label: "Your college", items: [
    { href: "/college-admin/profile", label: "Profile", icon: "profile" },
    { href: "/college-admin/media", label: "Photos & media", icon: "media" },
    { href: "/college-admin/facilities", label: "Facilities & highlights", icon: "facilities" },
  ] },
  { label: "Admissions", items: [
    { href: "/college-admin/courses", label: "Courses & fees", icon: "courses" },
    { href: "/college-admin/offers", label: "Offers", icon: "offers" },
    { href: "/college-admin/coupons", label: "Coupons", icon: "coupons" },
    { href: "/college-admin/applicants", label: "Applicants", icon: "applicants" },
  ] },
];

const str = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);

/**
 * College-admin shell — the (portal) route group, so it never wraps /college-admin/register (a sibling outside
 * this group): that page has to work for any signed-in account, before an institution exists to gate on.
 * Signed-out visitors are redirected by middleware (same as /admin). An account with no institution yet (not
 * registered, or still pending OPS approval) sees an explicit empty state instead of the dashboard.
 */
export default async function CollegeAdminLayout({ children }: { children: ReactNode }) {
  const { token, institutionId } = await collegeAdminSession();
  if (!institutionId) return <NoCollegeYet />;

  const [profile, me, claims] = await Promise.all([
    getCollegeAdminProfile(institutionId, token),
    token ? getMe(token).catch(() => null) : null,
    getSessionClaims(),
  ]);
  const college = profile.ok ? profile.data : {};
  const verification = str(college.verificationStatus);
  return (
    <ConsoleShell
      workspace={{
        kind: "College portal",
        name: str(college.name) ?? "Your college",
        detail: [str(college.districtName), str(college.stateName)].filter(Boolean).join(", ") || null,
        status: verification ? { label: verification === "VERIFIED" ? "Verified" : verification.charAt(0) + verification.slice(1).toLowerCase().replace(/_/g, " "), tone: verification === "VERIFIED" ? "success" : "warning" } : null,
      }}
      groups={NAV}
      links={[{ href: `/directory/${encodeURIComponent(institutionId)}`, label: "View public page", icon: "external" }]}
      user={{ name: me?.displayName ?? null, email: me?.email ?? claims?.email ?? null }}
    >
      {children}
    </ConsoleShell>
  );
}
