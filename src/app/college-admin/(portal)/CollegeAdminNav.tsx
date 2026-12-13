"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import s from "../college-admin.module.css";

const GROUPS = [
  { name: "Overview", links: [{ href: "/college-admin", label: "Dashboard" }] },
  { name: "Profile", links: [
    { href: "/college-admin/profile", label: "Profile" },
    { href: "/college-admin/media", label: "Media" },
    { href: "/college-admin/facilities", label: "Facilities & highlights" },
  ] },
  { name: "Admissions", links: [
    { href: "/college-admin/courses", label: "Courses & fees" },
    { href: "/college-admin/offers", label: "Offers" },
    { href: "/college-admin/coupons", label: "Coupons" },
    { href: "/college-admin/applicants", label: "Applicants" },
  ] },
];

export function CollegeAdminNav() {
  const path = usePathname();
  const current = (href: string) => (href === "/college-admin" ? path === href : path === href || path.startsWith(`${href}/`));
  return (
    <nav className={s.side} aria-label="College admin">
      <h2>College portal</h2>
      {GROUPS.map((g) => (
        <div key={g.name} style={{ display: "contents" }}>
          <span className={s.group}>{g.name}</span>
          {g.links.map((l) => <Link key={l.href} href={l.href} aria-current={current(l.href) ? "page" : undefined}>{l.label}</Link>)}
        </div>
      ))}
    </nav>
  );
}
