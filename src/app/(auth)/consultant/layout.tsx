import type { ReactNode } from "react";
import "@/styles/app.css";
import { ConsoleShell } from "@/components/console/ConsoleShell";
import { getMe } from "@/lib/account";
import { getAccessToken } from "@/lib/backend/session";

/** Frame for the consultant pages (assigned leads and one lead's detail). Each page does its own role check. */
export default async function ConsultantLayout({ children }: { children: ReactNode }) {
  const token = await getAccessToken();
  const me = token ? await getMe(token).catch(() => null) : null;
  return (
    <ConsoleShell
      workspace={{ kind: "Consultant", name: "Lead desk", detail: "Students assigned to you" }}
      groups={[{ items: [{ href: "/consultant/dashboard", label: "My leads", icon: "leads", alsoActive: "/consultant/leads" }] }]}
      user={{ name: me?.displayName ?? null, email: me?.email ?? null }}
    >
      {children}
    </ConsoleShell>
  );
}
