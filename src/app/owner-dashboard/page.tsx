import Link from "next/link";
import type { CSSProperties } from "react";
import { Button, Icon, Stat } from "@/components/ui";
import { ownerSession, opsGet } from "@/lib/superadmin";
import { LoadError } from "./ops/ui";
import s from "@/components/superadmin/dashboard.module.css";

export const metadata = { title: "Overview" };

type Overview = {
  counts: {
    totalColleges: number;
    partnerColleges: number;
    registrations: number;
    pendingOnboards: number;
    activeAdmins: number;
  };
  recentAudit: Array<{
    id: string;
    occurredAt: string;
    action: string;
    entityType: string;
    module: string | null;
  }>;
};

export default async function OwnerOverviewPage() {
  const { token } = await ownerSession();
  const res = await opsGet<Overview>("autofill", "/admin/overview", token);
  const counts = res.ok ? res.data.counts : null;
  const tiles = [
    { label: "Total colleges", value: counts ? counts.totalColleges.toLocaleString("en-IN") : "—", hint: "In the directory", tone: "neutral" as const },
    { label: "Partner colleges", value: counts ? counts.partnerColleges.toLocaleString("en-IN") : "—", hint: "Active partnerships", tone: "green" as const },
    { label: "Registrations", value: counts ? counts.registrations.toLocaleString("en-IN") : "—", hint: "Student accounts", tone: "blue" as const },
    { label: "Pending onboard", value: counts ? counts.pendingOnboards.toLocaleString("en-IN") : "—", hint: "Awaiting review", tone: "amber" as const },
    { label: "Active admins", value: counts ? counts.activeAdmins.toLocaleString("en-IN") : "—", hint: "With console access", tone: "neutral" as const },
  ];

  return (
    <div className={s.page}>
      <div className={s.lead}>
        <div>
          <h2>Overview</h2>
          <p>Platform pulse across colleges, partners, and student registrations.</p>
        </div>
      </div>

      {!res.ok ? <LoadError message={res.message} /> : null}

      <div className={s.tiles}>
        {tiles.map((t, i) => (
          <div key={t.label} className={s.tile} style={{ "--i": i } as CSSProperties}>
            <Stat label={t.label} value={t.value} hint={t.hint} tone={t.tone} />
          </div>
        ))}
      </div>

      <div className={s.grid2}>
        <section className={s.card}>
          <div className={s.cardHead}>
            <h3>Recent activity</h3>
            <Button href="/owner-dashboard/colleges" size="sm" variant="ghost">View colleges</Button>
          </div>
          {res.ok && res.data.recentAudit.length === 0 ? (
            <p>No audit rows yet.</p>
          ) : (
            <ul className={s.activity}>
              {(res.ok ? res.data.recentAudit : []).map((a) => (
                <li key={a.id}>
                  <span className={s.dot} data-tone="neutral" aria-hidden />
                  <strong>{a.action} · {a.entityType}{a.module ? ` · ${a.module}` : ""}</strong>
                  <time>{new Date(a.occurredAt).toLocaleString("en-IN")}</time>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className={s.card}>
          <div className={s.cardHead}>
            <h3>Shortcuts</h3>
          </div>
          <div className={s.quick}>
            <Link href="/owner-dashboard/colleges">
              College onboard <span>Review registrations and listings</span>
            </Link>
            <Link href="/owner-dashboard/ops">
              Ops dashboard <span><Icon name="external" size={14} /></span>
            </Link>
            <Link href="/owner-dashboard/ops/jobs">
              Jobs <span>Run reminder and recommendation jobs</span>
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
