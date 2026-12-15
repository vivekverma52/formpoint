"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import s from "../dashboard.module.css";

const TABS = [
  { href: "/owner-dashboard/catalog", label: "Overview", exact: true },
  { href: "/owner-dashboard/catalog/streams", label: "Streams" },
  { href: "/owner-dashboard/catalog/courses", label: "Courses" },
  { href: "/owner-dashboard/catalog/colleges", label: "Colleges" },
  { href: "/owner-dashboard/catalog/cities", label: "Cities" },
  { href: "/owner-dashboard/catalog/filters", label: "Filters" },
  { href: "/owner-dashboard/catalog/exams", label: "Exams" },
  { href: "/owner-dashboard/catalog/boards", label: "Boards" },
];

export function CatalogNav() {
  const path = usePathname();
  return (
    <nav className={s.subNav} aria-label="Catalog sections">
      {TABS.map((t) => {
        const active = t.exact ? path === t.href : path === t.href || path.startsWith(`${t.href}/`);
        return (
          <Link key={t.href} href={t.href} className={s.subNavLink} aria-current={active ? "page" : undefined}>
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
