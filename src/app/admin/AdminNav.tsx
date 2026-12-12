"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import s from "./admin.module.css";

const GROUPS = [
  { name: "Overview", links: [{ href: "/admin", label: "Dashboard" }] },
  { name: "People", links: [
    { href: "/admin/accounts", label: "Accounts" },
    { href: "/admin/deletion-requests", label: "Deletion requests" },
    { href: "/admin/parent-links", label: "Parent links" },
  ] },
  { name: "Colleges", links: [
    { href: "/admin/colleges", label: "Registrations & rankings" },
    { href: "/admin/claims", label: "College claims" },
    { href: "/admin/disclosures", label: "AICTE disclosures" },
  ] },
  { name: "Content", links: [
    { href: "/admin/scholarships", label: "Scholarships" },
    { href: "/admin/notices", label: "Exam notices" },
    { href: "/admin/coverage-gaps", label: "Coverage gaps" },
  ] },
  { name: "Visitors", links: [
    { href: "/admin/visitors", label: "Visitors" },
    { href: "/admin/leads", label: "Help requests" },
  ] },
  { name: "Messaging", links: [
    { href: "/admin/notifications", label: "Templates" },
    { href: "/admin/notifications/delivery", label: "Delivery log" },
  ] },
  { name: "Money", links: [{ href: "/admin/reward-claims", label: "Reward claims" }] },
];
const HREFS = GROUPS.flatMap((g) => g.links.map((l) => l.href));

export function AdminNav() {
  const path = usePathname();
  // The longest matching link wins, so /admin/notifications/delivery doesn't also light up Templates.
  const active = HREFS.filter((h) => path === h || (h !== "/admin" && path.startsWith(`${h}/`))).sort((x, y) => y.length - x.length)[0];
  const current = (href: string) => href === active;
  return (
    <nav className={s.side} aria-label="Admin">
      <h2>Admin console</h2>
      {GROUPS.map((g) => (
        <div key={g.name} style={{ display: "contents" }}>
          <span className={s.group}>{g.name}</span>
          {g.links.map((l) => <Link key={l.href} href={l.href} aria-current={current(l.href) ? "page" : undefined}>{l.label}</Link>)}
        </div>
      ))}
    </nav>
  );
}
