import Link from "next/link";
import type { CSSProperties } from "react";
import { Button, Icon, Stat } from "@/components/ui";
import { overviewStats, recentActivity } from "@/components/superadmin/dummy-data";
import s from "@/components/superadmin/dashboard.module.css";

export const metadata = { title: "Overview" };

export default function OwnerOverviewPage() {
  const tiles = [
    { label: "Total colleges", value: overviewStats.totalColleges.toLocaleString("en-IN"), hint: "In the directory", tone: "neutral" as const },
    { label: "Partner colleges", value: overviewStats.partnerColleges.toLocaleString("en-IN"), hint: "Active partnerships", tone: "green" as const },
    { label: "Registrations", value: overviewStats.totalRegistrations.toLocaleString("en-IN"), hint: "All-time students", tone: "blue" as const },
    { label: "Pending onboard", value: overviewStats.pendingOnboards.toLocaleString("en-IN"), hint: "Awaiting review", tone: "amber" as const },
    { label: "Active admins", value: overviewStats.activeAdmins.toLocaleString("en-IN"), hint: "With console access", tone: "neutral" as const },
    { label: "Monthly growth", value: `${overviewStats.monthlyGrowthPct}%`, hint: "Registrations vs last month", tone: "green" as const },
  ];

  return (
    <div className={s.page}>
      <div className={s.lead}>
        <div>
          <h2>Overview</h2>
          <p>Platform pulse across colleges, partners, and student registrations. Numbers are demo data for now.</p>
        </div>
      </div>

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
          <ul className={s.activity}>
            {recentActivity.map((a) => (
              <li key={a.id}>
                <span className={s.dot} data-tone={a.tone} aria-hidden />
                <strong>{a.title}</strong>
                <time>{a.time}</time>
              </li>
            ))}
          </ul>
        </section>

        <section className={s.card}>
          <div className={s.cardHead}>
            <h3>Shortcuts</h3>
          </div>
          <div className={s.quick}>
            <Link href="/owner-dashboard/colleges">
              College onboard <span>Manage partners</span>
            </Link>
            <Link href="/admin">
              Ops admin console <span><Icon name="external" size={14} /></span>
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
