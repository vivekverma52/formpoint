import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Button, Container, EmptyState } from "@/components/ui";
import { collegeAdminSession } from "@/lib/college-admin";
import { CollegeAdminNav } from "./CollegeAdminNav";
import s from "../college-admin.module.css";

export const metadata: Metadata = { title: { default: "College portal", template: "%s · College portal" }, robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

/**
 * College-admin shell — the (portal) route group, so it never wraps /college-admin/register (a sibling outside
 * this group): that page has to work for any signed-in account, before an institution exists to gate on.
 * Signed-out visitors are redirected by middleware (same as /admin). An account with no institution yet (not
 * registered, or still pending OPS approval) sees an explicit empty state instead of the dashboard.
 */
export default async function CollegeAdminLayout({ children }: { children: ReactNode }) {
  const { institutionId } = await collegeAdminSession();
  if (!institutionId) {
    return (
      <Container>
        <div className={s.forbidden}>
          <EmptyState
            title="You don't have a registered college yet."
            description="Register your college and FormPoint's ops team will review it. Once approved, this portal unlocks for your institution."
            action={<Button href="/college-admin/register" variant="primary">Register a college</Button>}
          />
        </div>
      </Container>
    );
  }
  return (
    <Container>
      <div className={s.shell}>
        <CollegeAdminNav />
        <div className={s.main}>{children}</div>
      </div>
    </Container>
  );
}
