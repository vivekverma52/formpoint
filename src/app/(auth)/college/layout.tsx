import type { ReactNode } from "react";
import "@/styles/app.css";
import { ConsoleShell, type ConsoleNavItem } from "@/components/console/ConsoleShell";
import { getMe } from "@/lib/account";
import { getAccessToken } from "@/lib/backend/session";
import { getDirectoryCollege } from "@/lib/directory";

/**
 * Frame for /college/dashboard (COLLEGE_ADMIN, read-only view). The page does its own role check; this only
 * draws the console around it. With exactly one linked institution the sidebar card names it; with several,
 * the page's own picker chooses between them.
 */
export default async function CollegeConsoleLayout({ children }: { children: ReactNode }) {
  const token = await getAccessToken();
  const me = token ? await getMe(token).catch(() => null) : null;
  const ids = [...new Set((me?.scopedRoles ?? []).filter((r) => r.role === "COLLEGE_ADMIN" && r.scopeId).map((r) => r.scopeId as string))];
  const only = ids.length === 1 ? await getDirectoryCollege(ids[0]!).catch(() => null) : null;

  const links: ConsoleNavItem[] = [
    ...(ids.length ? [{ href: "/college-admin", label: "Manage your college", icon: "manage" as const }] : []),
    ...(only ? [{ href: `/directory/${encodeURIComponent(ids[0]!)}`, label: "View public page", icon: "external" as const }] : []),
  ];
  return (
    <ConsoleShell
      workspace={{
        kind: "College",
        name: only?.name ?? (ids.length > 1 ? `${ids.length} colleges` : "College dashboard"),
        detail: only ? [only.districtName, only.stateName].filter(Boolean).join(", ") || null : null,
        status: only?.verificationStatus ? { label: only.verificationStatus === "VERIFIED" ? "Verified" : only.verificationStatus.charAt(0) + only.verificationStatus.slice(1).toLowerCase().replace(/_/g, " "), tone: only.verificationStatus === "VERIFIED" ? "success" : "warning" } : null,
      }}
      groups={[{ items: [{ href: "/college/dashboard", label: "Dashboard", icon: "dashboard" }] }]}
      links={links}
      user={{ name: me?.displayName ?? null, email: me?.email ?? null }}
    >
      {children}
    </ConsoleShell>
  );
}
