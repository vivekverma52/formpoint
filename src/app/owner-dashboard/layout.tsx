import type { Metadata } from "next";
import type { ReactNode } from "react";
import { OwnerShell } from "@/components/superadmin/Shell";
import { ownerSession } from "@/lib/superadmin";

export const metadata: Metadata = {
  title: { default: "Owner dashboard", template: "%s · Owner" },
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function OwnerDashboardLayout({ children }: { children: ReactNode }) {
  const { user } = await ownerSession();
  return <OwnerShell user={user}>{children}</OwnerShell>;
}
