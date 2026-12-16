import type { Metadata } from "next";
import { EmptyState } from "@/components/ui";
import { getLeads } from "@/lib/consultant";
import { requireRole } from "@/lib/roleGate";
import { LeadsList } from "./LeadsList";
import s from "../consultant.module.css";

export const metadata: Metadata = { title: "Consultant dashboard", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

/**
 * A consultant's assigned leads (autofill-service /consultant/leads — self-scoped: a consultant only ever
 * sees leads assigned to them, enforced by the service, not by anything here).
 */
export default async function ConsultantDashboardPage() {
  const gate = await requireRole("CONSULTANT", "/consultant/dashboard");

  if (!gate.ok) {
    return (
      <div className={s.page}>
        <header className={s.top}><h1>Consultant dashboard</h1></header>
        {gate.reason === "forbidden" ? (
          <EmptyState title="You don't have consultant access" description="This dashboard is for FormPoint consultants with leads assigned to them. If that should be you, ask your manager to grant you the Consultant role." />
        ) : (
          <p className={s.notice} role="status">Your account details couldn&apos;t be loaded right now. Please refresh in a moment.</p>
        )}
      </div>
    );
  }

  let leads: Awaited<ReturnType<typeof getLeads>> | null = null;
  let error: string | null = null;
  try {
    leads = await getLeads(gate.token);
  } catch {
    error = "Your leads couldn't be loaded right now. Please refresh in a moment.";
  }

  return (
    <div className={s.page}>
      <header className={s.top}>
        <div>
          <h1>My leads</h1>
          <p>Students interested in applying who&apos;ve been assigned to you.</p>
        </div>
      </header>

      <section className={s.card} aria-labelledby="leads-title">
        <div className={s.cardHead}>
          <h2 id="leads-title">Assigned leads</h2>
          <p>{leads ? `${leads.length} lead${leads.length === 1 ? "" : "s"}` : ""}</p>
        </div>
        {error ? (
          <p className={s.notice} role="status">{error}</p>
        ) : leads && leads.length ? (
          <LeadsList leads={leads} />
        ) : (
          <p className={s.muted}>No leads are assigned to you yet.</p>
        )}
      </section>
    </div>
  );
}
