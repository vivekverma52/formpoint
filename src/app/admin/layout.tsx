import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Button, Container, EmptyState } from "@/components/ui";
import { adminSession } from "@/lib/admin";
import { AdminNav } from "./AdminNav";
import s from "./admin.module.css";

export const metadata: Metadata = { title: { default: "Admin", template: "%s · Admin" }, robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

/** Admin console shell. Signed-out visitors are redirected by middleware; non-admins see a clear "no access". */
export default async function AdminLayout({ children }: { children: ReactNode }) {
  const { forbidden } = await adminSession();
  if (forbidden) {
    return (
      <Container>
        <div className={s.forbidden}>
          <EmptyState title="You don't have access to the admin console." description="It's for FormPoint operations and data team members."
            action={<Button href="/account" variant="primary">Go to my account</Button>} />
        </div>
      </Container>
    );
  }
  return (
    <Container>
      <div className={s.shell}>
        <AdminNav />
        <div className={s.main}>{children}</div>
      </div>
    </Container>
  );
}
