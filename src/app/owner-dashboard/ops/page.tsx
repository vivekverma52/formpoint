import Link from "next/link";
import { ownerSession, opsGet } from "@/lib/superadmin";
import s from "./ops.module.css";

export const metadata = { title: "Ops dashboard" };

/** GET /admin/notifications/templates has no status filter — fetch everything and count DRAFT ourselves. */
async function draftTemplateCount(token: string) {
  const r = await opsGet<Record<string, unknown>[]>("notification", "/admin/notifications/templates", token);
  return r.ok && Array.isArray(r.data) ? r.data.filter((t) => t.status === "DRAFT").length : null;
}

/** Review queues at a glance. Counts come from each queue's list endpoint. */
export default async function OpsDashboard() {
  const { token } = await ownerSession();
  const count = async (service: "auth" | "autofill" | "payment" | "notification", path: string) => {
    const r = await opsGet<unknown[]>(service, path, token);
    return r.ok && Array.isArray(r.data) ? r.data.length : null;
  };
  const [pendingColleges, claims, disclosures, notices, deletions, rewards, stuckOrders, draftTemplates, pendingScholarships] = await Promise.all([
    count("autofill", "/admin/colleges/pending"),
    count("autofill", "/admin/claims?status=PENDING"),
    count("autofill", "/admin/disclosures?status=PENDING_REVIEW"),
    count("autofill", "/admin/notices?status=PENDING_REVIEW"),
    count("auth", "/admin/deletion-requests"),
    count("payment", "/admin/reward-claims?status=PENDING_REVIEW"),
    count("payment", "/admin/payment-orders"),
    draftTemplateCount(token),
    count("autofill", "/admin/scholarships/import/candidates"),
  ]);
  const tiles = [
    { href: "/owner-dashboard/ops/college-approvals", n: pendingColleges, label: "Colleges awaiting approval" },
    { href: "/owner-dashboard/ops/claims", n: claims, label: "College claims to review" },
    { href: "/owner-dashboard/ops/disclosures", n: disclosures, label: "AICTE disclosures to review" },
    { href: "/owner-dashboard/ops/notices", n: notices, label: "Exam-date notices to review" },
    { href: "/owner-dashboard/ops/deletion-requests", n: deletions, label: "Account deletion requests" },
    { href: "/owner-dashboard/ops/reward-claims", n: rewards, label: "Reward claims to review" },
    { href: "/owner-dashboard/ops/payment-orders", n: stuckOrders, label: "Open payment orders" },
    { href: "/owner-dashboard/ops/notifications/templates", n: draftTemplates, label: "Templates awaiting approval" },
    { href: "/owner-dashboard/ops/scholarships-govt", n: pendingScholarships, label: "Scholarship schemes awaiting import" },
    { href: "/owner-dashboard/ops/content", n: null, label: "Manage site content" },
  ];
  return (
    <>
      <div className={s.title}><div><h1>Ops</h1><p>What needs attention right now.</p></div></div>
      <div className={s.tiles}>
        {tiles.map((t) => (
          <Link key={t.href} href={t.href} className={s.tile}>
            <b>{t.n ?? "—"}</b>
            <span>{t.label}{t.n === null && t.href !== "/owner-dashboard/ops/content" ? " (couldn't load)" : ""}</span>
          </Link>
        ))}
      </div>
    </>
  );
}
