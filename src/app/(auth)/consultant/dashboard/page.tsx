import type { Metadata } from "next";
import { Inbox, PhoneCall, ShieldOff, Trophy, UserPlus } from "lucide-react";
import { SectionCard } from "@/components/app-shell/SectionCard";
import { EmptyBlock, StatTile } from "@/components/console/kit";
import { Alert } from "@/components/shadcn/alert";
import { Stagger, StaggerItem } from "@/components/shadcn/motion";
import { getLeads } from "@/lib/consultant";
import { requireRole } from "@/lib/roleGate";
import { LeadsList } from "./LeadsList";

export const metadata: Metadata = { title: "My leads", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const WORKING = ["CONTACTED", "QUALIFIED", "SHORTLISTED", "APPLIED"];

/**
 * A consultant's assigned leads (autofill-service /consultant/leads — self-scoped: a consultant only ever
 * sees leads assigned to them, enforced by the service, not by anything here).
 */
export default async function ConsultantDashboardPage() {
  const gate = await requireRole("CONSULTANT", "/consultant/dashboard");

  if (!gate.ok) {
    return (
      <>
        <h1 className="sr-only">My leads</h1>
        {gate.reason === "forbidden" ? (
          <EmptyBlock icon={<ShieldOff />} title="You don't have consultant access" className="py-16">
            This page is for FormPoint consultants with students assigned to them. If that should be you, ask your manager to give you the Consultant role.
          </EmptyBlock>
        ) : (
          <Alert tone="warning">Your account details couldn&apos;t be loaded right now. Please refresh in a moment.</Alert>
        )}
      </>
    );
  }

  let leads: Awaited<ReturnType<typeof getLeads>> | null = null;
  let error: string | null = null;
  try {
    leads = await getLeads(gate.token);
  } catch {
    error = "Your leads couldn't be loaded right now. Please refresh in a moment.";
  }
  const count = (stages: string[]) => (leads ? leads.filter((l) => stages.includes(l.stage)).length : null);

  return (
    <>
      <h1 className="sr-only">My leads</h1>

      <Stagger className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-3 lg:gap-4">
        <StaggerItem><StatTile href="#leads" icon={<UserPlus />} value={count(["NEW"])} label="New, not contacted" /></StaggerItem>
        <StaggerItem><StatTile href="#leads" icon={<PhoneCall />} tone="amber" value={count(WORKING)} label="In progress" hint="Contacted to applied" /></StaggerItem>
        <StaggerItem><StatTile href="#leads" icon={<Trophy />} tone="green" value={count(["WON"])} label="Won" /></StaggerItem>
      </Stagger>

      <SectionCard id="leads" icon={<Inbox />} title="Assigned leads"
        description={leads ? `${leads.length} student${leads.length === 1 ? "" : "s"} interested in applying, assigned to you` : undefined}>
        {error ? (
          <Alert tone="warning">{error}</Alert>
        ) : leads && leads.length ? (
          <LeadsList leads={leads} />
        ) : (
          <EmptyBlock icon={<Inbox />} title="No leads yet">Students assigned to you will appear here.</EmptyBlock>
        )}
      </SectionCard>
    </>
  );
}
