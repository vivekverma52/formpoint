"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Icon, IconButton, ThemeToggle } from "@/components/ui";
import { logoutAction } from "@/app/(auth)/actions";
import s from "./shell.module.css";

export interface ShellUser {
  name: string;
  email: string;
  role: string;
}

const TITLES: Record<string, { eyebrow: string; title: string }> = {
  "/owner-dashboard": { eyebrow: "Dashboard", title: "Overview" },
  "/owner-dashboard/colleges": { eyebrow: "Colleges", title: "College onboard" },
  "/owner-dashboard/profile": { eyebrow: "Account", title: "Profile" },
  "/owner-dashboard/catalog": { eyebrow: "Catalog", title: "Explore catalog" },
  "/owner-dashboard/catalog/streams": { eyebrow: "Catalog", title: "Streams" },
  "/owner-dashboard/catalog/courses": { eyebrow: "Catalog", title: "Courses" },
  "/owner-dashboard/catalog/colleges": { eyebrow: "Catalog", title: "Colleges" },
  "/owner-dashboard/catalog/cities": { eyebrow: "Catalog", title: "Cities" },
  "/owner-dashboard/catalog/filters": { eyebrow: "Catalog", title: "Filter bands" },
  "/owner-dashboard/catalog/exams": { eyebrow: "Catalog", title: "Exams" },
  "/owner-dashboard/catalog/boards": { eyebrow: "Catalog", title: "Boards" },
  "/owner-dashboard/home": { eyebrow: "Home", title: "Home CMS" },
  "/owner-dashboard/home/featured": { eyebrow: "Home", title: "Featured" },
  "/owner-dashboard/content/news": { eyebrow: "Content", title: "News" },
  "/owner-dashboard/content/exams": { eyebrow: "Content", title: "Exams" },
  "/owner-dashboard/content/scholarships": { eyebrow: "Content", title: "Scholarships" },
  "/owner-dashboard/commerce/coupons": { eyebrow: "Commerce", title: "Coupons" },
  "/owner-dashboard/navigation/categories": { eyebrow: "Navigation", title: "Categories" },
  "/owner-dashboard/data/rankings": { eyebrow: "Data", title: "Rankings" },
  "/owner-dashboard/data/predictor": { eyebrow: "Data", title: "Predictor" },
  "/owner-dashboard/leads": { eyebrow: "Ops", title: "Leads" },
};

function titleFor(path: string): { eyebrow: string; title: string } {
  const exact = TITLES[path];
  if (exact) return exact;
  if (path.startsWith("/owner-dashboard/catalog")) return { eyebrow: "Catalog", title: "Explore catalog" };
  if (path.startsWith("/owner-dashboard/home")) return { eyebrow: "Home", title: "Home CMS" };
  if (path.startsWith("/owner-dashboard/content")) return { eyebrow: "Content", title: "Content" };
  if (path.startsWith("/owner-dashboard/commerce")) return { eyebrow: "Commerce", title: "Commerce" };
  if (path.startsWith("/owner-dashboard/navigation")) return { eyebrow: "Navigation", title: "Navigation" };
  if (path.startsWith("/owner-dashboard/data")) return { eyebrow: "Data", title: "Data" };
  if (path.startsWith("/owner-dashboard/colleges")) {
    return TITLES["/owner-dashboard/colleges"] ?? { eyebrow: "Colleges", title: "College onboard" };
  }
  return { eyebrow: "Super Admin", title: "Dashboard" };
}

export function TopBar({
  path,
  user,
  onMobileOpen,
}: {
  path: string;
  user: ShellUser;
  onMobileOpen: () => void;
}) {
  const { eyebrow, title } = titleFor(path);
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const initials = user.name.split(/\s+/).map((p) => p[0]).join("").slice(0, 2).toUpperCase() || "SA";

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <header className={s.top}>
      <div className={s.topLeft}>
        <IconButton
          icon="grid"
          label="Open menu"
          variant="ghost"
          className={s.mobileToggle}
          onClick={onMobileOpen}
        />
        <div>
          <div className={s.eyebrow}>{eyebrow}</div>
          <h1>{title}</h1>
        </div>
      </div>

      <div className={s.topRight}>
        <ThemeToggle />
        <div className={s.menuWrap} ref={wrap}>
          <button
            type="button"
            className={s.avatarBtn}
            aria-expanded={open}
            aria-haspopup="menu"
            onClick={() => setOpen((v) => !v)}
          >
            <span className={s.avatar} aria-hidden>{initials}</span>
            <span className={s.avatarMeta}>
              <strong>{user.name}</strong>
              <span>{user.role}</span>
            </span>
            <Icon name="chevronDown" size={14} />
          </button>
          {open && (
            <div className={s.menu} role="menu">
              <Link href="/owner-dashboard/profile" role="menuitem" onClick={() => setOpen(false)}>
                <Icon name="briefcase" size={16} /> Profile
              </Link>
              <form action={logoutAction}>
                <button type="submit" role="menuitem">
                  <Icon name="external" size={16} /> Sign out
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
