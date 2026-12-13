<<<<<<< HEAD
import Link from "next/link";
import { adminGet, adminSession } from "@/lib/admin";
import { rowsOf } from "./ui";
import s from "./admin.module.css";

export const metadata = { title: "Dashboard" };

/** Review queues at a glance. Counts come from each queue's list endpoint. */
export default async function AdminDashboard() {
  const { token } = await adminSession();
  const count = async (service: "auth" | "autofill" | "payment" | "notification", path: string, keep?: (r: Record<string, unknown>) => boolean) => {
    const r = await adminGet<unknown>(service, path, token);
    if (!r.ok || !(Array.isArray(r.data) || (r.data && typeof r.data === "object"))) return null;
    const rows = rowsOf(r.data);
    return keep ? rows.filter(keep).length : rows.length;
  };
  const [claims, disclosures, notices, deletions, rewards, imports, leads, drafts] = await Promise.all([
    count("autofill", "/admin/claims?status=PENDING"),
    count("autofill", "/admin/disclosures?status=PENDING_REVIEW"),
    count("autofill", "/admin/notices?status=PENDING_REVIEW"),
    count("auth", "/admin/deletion-requests"),
    count("payment", "/admin/reward-claims?status=PENDING_REVIEW"),
    count("autofill", "/admin/scholarships/import/candidates"),
    count("autofill", "/admin/visitors/contact-captures"),
    count("notification", "/admin/notifications/templates", (r) => String(r.status ?? "").toUpperCase() === "DRAFT"),
  ]);
  const tiles = [
    { href: "/admin/claims", n: claims, label: "College claims to review" },
    { href: "/admin/disclosures", n: disclosures, label: "AICTE disclosures to review" },
    { href: "/admin/notices", n: notices, label: "Exam-date notices to review" },
    { href: "/admin/deletion-requests", n: deletions, label: "Account deletion requests" },
    { href: "/admin/reward-claims", n: rewards, label: "Reward claims to review" },
    { href: "/admin/scholarships?tab=import", n: imports, label: "Scholarships waiting to import" },
    { href: "/admin/leads", n: leads, label: "Help requests from visitors" },
    { href: "/admin/notifications", n: drafts, label: "Template drafts to approve" },
  ];
  return (
    <>
      <div className={s.title}><div><h1>Dashboard</h1><p>What needs attention right now.</p></div></div>
      <div className={s.tiles}>
        {tiles.map((t) => (
          <Link key={t.href} href={t.href} className={s.tile}>
            <b>{t.n ?? "—"}</b>
            <span>{t.label}{t.n === null ? " (couldn't load)" : ""}</span>
          </Link>
        ))}
      </div>
    </>
  );
=======
import { redirect } from "next/navigation";

/** The old /admin console is retired — Phase 2 consolidated all real admin logic into /owner-dashboard/ops. */
export default function AdminDashboardRedirect() {
  redirect("/owner-dashboard/ops");
>>>>>>> 3029c3b7f3a9d37ea824f5ae11a014ce0ab35d0b
}
