"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "@/components/ui";
import s from "./shell.module.css";

const GROUPS: { name: string; links: { href: string; label: string; icon: IconName; exact?: boolean }[] }[] = [
  {
    name: "Main",
    links: [
      { href: "/owner-dashboard", label: "Overview", icon: "grid", exact: true },
      { href: "/owner-dashboard/colleges", label: "College onboard", icon: "cap" },
      { href: "/owner-dashboard/catalog", label: "Catalog", icon: "compass" },
    ],
  },
  {
    name: "Home",
    links: [
      { href: "/owner-dashboard/home", label: "Home CMS", icon: "form", exact: true },
      { href: "/owner-dashboard/home/featured", label: "Featured", icon: "award" },
    ],
  },
  {
    name: "Content",
    links: [
      { href: "/owner-dashboard/content/news", label: "News", icon: "chat" },
      { href: "/owner-dashboard/content/exams", label: "Exams", icon: "clock" },
      { href: "/owner-dashboard/content/scholarships", label: "Scholarships", icon: "trophy" },
    ],
  },
  {
    name: "Commerce",
    links: [
      { href: "/owner-dashboard/commerce/coupons", label: "Coupons", icon: "briefcase" },
    ],
  },
  {
    name: "Navigation",
    links: [
      { href: "/owner-dashboard/navigation/categories", label: "Categories", icon: "filter" },
    ],
  },
  {
    name: "Data",
    links: [
      { href: "/owner-dashboard/data/rankings", label: "Rankings", icon: "chart" },
      { href: "/owner-dashboard/data/predictor", label: "Predictor", icon: "target" },
    ],
  },
  {
    name: "Ops",
    links: [
      { href: "/owner-dashboard/leads", label: "Leads", icon: "bell" },
      { href: "/owner-dashboard/ops", label: "Ops dashboard", icon: "grid", exact: true },
      { href: "/owner-dashboard/ops/college-approvals", label: "College approvals", icon: "check" },
      { href: "/owner-dashboard/ops/colleges", label: "Colleges & contracts", icon: "cap" },
      { href: "/owner-dashboard/ops/accounts", label: "Accounts", icon: "management" },
      { href: "/owner-dashboard/ops/claims", label: "College claims", icon: "gavel" },
      { href: "/owner-dashboard/ops/disclosures", label: "AICTE disclosures", icon: "info" },
      { href: "/owner-dashboard/ops/notices", label: "Exam notices", icon: "clock" },
      { href: "/owner-dashboard/ops/deletion-requests", label: "Deletion requests", icon: "close" },
      { href: "/owner-dashboard/ops/parent-links", label: "Parent links", icon: "chat" },
      { href: "/owner-dashboard/ops/coverage-gaps", label: "Coverage gaps", icon: "search" },
      { href: "/owner-dashboard/ops/reward-claims", label: "Reward claims", icon: "rupee" },
      { href: "/owner-dashboard/ops/payment-orders", label: "Payment orders", icon: "briefcase" },
      { href: "/owner-dashboard/ops/scholarships-govt", label: "Govt. scholarships", icon: "trophy" },
      { href: "/owner-dashboard/ops/notifications/templates", label: "Notification templates", icon: "chat" },
      { href: "/owner-dashboard/ops/notifications/delivery", label: "Delivery log", icon: "clock" },
    ],
  },
  {
    // Real, backend-wired CMS (Phase 4) -- the "Home"/"Content"/"Navigation" groups above still point at the
    // original dummy-data pages; these replace them one content type at a time rather than cutting over at once.
    name: "Content (live)",
    links: [
      { href: "/owner-dashboard/ops/content", label: "Content overview", icon: "grid", exact: true },
      { href: "/owner-dashboard/ops/content/home", label: "Homepage", icon: "form" },
      { href: "/owner-dashboard/ops/content/featured", label: "Featured", icon: "award" },
      { href: "/owner-dashboard/ops/content/news", label: "News", icon: "chat" },
      { href: "/owner-dashboard/ops/content/exam-teasers", label: "Exam teasers", icon: "clock" },
      { href: "/owner-dashboard/ops/content/deadlines", label: "Deadlines", icon: "bell" },
      { href: "/owner-dashboard/ops/content/scholarship-teasers", label: "Scholarship teasers", icon: "trophy" },
      { href: "/owner-dashboard/ops/content/categories", label: "Nav categories", icon: "filter" },
    ],
  },
];

export function Sidebar({
  collapsed,
  onToggle,
}: {
  collapsed: boolean;
  onToggle: () => void;
}) {
  const path = usePathname();
  const current = (href: string, exact?: boolean) =>
    exact ? path === href : path === href || path.startsWith(`${href}/`);

  return (
    <aside className={s.side} aria-label="Super admin">
      <div className={s.brand}>
        <div className={s.brandMark} aria-hidden>
          <Icon name="award" size={18} />
        </div>
        <div className={s.brandText}>
          <strong>FormPoint</strong>
          <span>Super Admin</span>
        </div>
      </div>

      <nav className={s.nav}>
        {GROUPS.map((g) => (
          <div key={g.name} style={{ display: "contents" }}>
            <div className={s.group}>{g.name}</div>
            {g.links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className={s.link}
                title={collapsed ? l.label : undefined}
                aria-current={current(l.href, l.exact) ? "page" : undefined}
              >
                <span className={s.linkIcon}><Icon name={l.icon} size={18} /></span>
                <span className={s.linkLabel}>{l.label}</span>
              </Link>
            ))}
          </div>
        ))}
      </nav>

      <div className={s.sideFoot}>
        <button type="button" className={s.collapseBtn} onClick={onToggle} aria-pressed={collapsed}>
          <Icon name={collapsed ? "chevronRight" : "chevronLeft"} size={18} />
          <span>{collapsed ? "Expand" : "Collapse"}</span>
        </button>
      </div>
    </aside>
  );
}
