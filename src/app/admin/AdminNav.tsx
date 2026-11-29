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
  { name: "Content", links: [
    { href: "/admin/claims", label: "College claims" },
    { href: "/admin/disclosures", label: "AICTE disclosures" },
    { href: "/admin/notices", label: "Exam notices" },
    { href: "/admin/coverage-gaps", label: "Coverage gaps" },
  ] },
  { name: "Money", links: [{ href: "/admin/reward-claims", label: "Reward claims" }] },
];

export function AdminNav() {
  const path = usePathname();
  const current = (href: string) => (href === "/admin" ? path === href : path === href || path.startsWith(`${href}/`));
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
