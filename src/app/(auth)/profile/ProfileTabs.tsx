"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import s from "./profile.module.css";

const TABS = [
  { href: "/profile", label: "Overview" },
  { href: "/profile/personal", label: "Personal" },
  { href: "/profile/address", label: "Address" },
  { href: "/profile/education", label: "Education" },
  { href: "/profile/scores", label: "Entrance scores" },
  { href: "/profile/documents", label: "Documents" },
];

export function ProfileTabs() {
  const path = usePathname();
  return (
    <nav className={s.tabs} aria-label="Profile sections">
      {TABS.map((t) => <Link key={t.href} href={t.href} aria-current={path === t.href ? "page" : undefined}>{t.label}</Link>)}
    </nav>
  );
}
