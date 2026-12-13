import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Button, Container, EmptyState } from "@/components/ui";
import { OwnerShell } from "@/components/superadmin/Shell";
import { ownerSession } from "@/lib/superadmin";

export const metadata: Metadata = {
  title: { default: "Owner dashboard", template: "%s · Owner" },
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

/** Signed-out visitors are redirected by ownerSession() itself (middleware doesn't gate this path — see middleware.ts); a signed-in non-admin sees a clear "no access" instead of the shell. */
export default async function OwnerDashboardLayout({ children }: { children: ReactNode }) {
  const { user, forbidden } = await ownerSession();
  if (forbidden) {
    return (
      <Container>
        <div style={{ padding: "48px 0" }}>
          <EmptyState title="You don't have access to the owner dashboard." description="It's for FormPoint operations and data team members."
            action={<Button href="/account" variant="primary">Go to my account</Button>} />
        </div>
      </Container>
    );
  }
  return <OwnerShell user={user}>{children}</OwnerShell>;
}
