"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Bell, LayoutDashboard, LogOut, Settings, Shield, UserRound, Wallet } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { logoutAction } from "@/app/(auth)/actions";
import { SESSION_CHANGED } from "@/lib/session-event";
import { AuthModal } from "./AuthModal";
import m from "./AccountMenu.module.css";
import { NotificationBell } from "./NotificationBell";

/** Fired by profile forms after a successful save, so the header ring updates without a navigation. */
export const PROFILE_UPDATED = "fp:profile-updated";

const PLATFORM_ADMIN_ROLES = ["OPS", "DATA_TEAM", "SUPER_ADMIN"];
const COLLEGE_ADMIN_ROLES = ["COLLEGE_ADMIN", "COLLEGE_STAFF"];

/**
 * Header sign-in button. Signed out: "Login" opens the sign-in / sign-up popup. Signed in: the notification bell
 * and "My account" with a profile-completion ring (the bell lives here so signed-out visitors never request an inbox).
 * Server HTML renders "Login" (pages stay static), then /api/session decides; re-checked on navigation. A platform
 * admin or college admin gets their own console linked here too (and skips the student-only profile ring) — the
 * flat `roles` claim is enough for this, no need for the institution-scoped `scopedRoles` claim.
 */
export function AccountButton({ className }: { className?: string }) {
  const [signedIn, setSignedIn] = useState(false);
  const [roles, setRoles] = useState<string[]>([]);
  const [percent, setPercent] = useState<number | null>(null);
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const isPlatformAdmin = roles.some((r) => PLATFORM_ADMIN_ROLES.includes(r));
  const isCollegeAdmin = roles.some((r) => COLLEGE_ADMIN_ROLES.includes(r));

  useEffect(() => {
    let live = true;
    const load = () => fetch("/api/session", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { signedIn: false }))
      .then((d: { signedIn?: boolean; roles?: string[] }) => {
        if (!live) return;
        setSignedIn(Boolean(d.signedIn));
        setRoles(d.roles ?? []);
      })
      .catch(() => undefined);
    load();
    window.addEventListener(SESSION_CHANGED, load);
    return () => { live = false; window.removeEventListener(SESSION_CHANGED, load); };
  }, [pathname]);

  // Profile completion for the ring: on sign-in, on navigation, and after each profile save.
  // Meaningless for a platform/college admin (there's no student profile to complete), so skip it for them.
  useEffect(() => {
    if (!signedIn || isPlatformAdmin || isCollegeAdmin) { setPercent(null); return; }
    let live = true;
    const load = () => fetch("/api/session/progress", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { percent: null }))
      .then((d: { percent?: number | null }) => { if (live) setPercent(typeof d.percent === "number" ? d.percent : null); })
      .catch(() => undefined);
    load();
    window.addEventListener(PROFILE_UPDATED, load);
    return () => { live = false; window.removeEventListener(PROFILE_UPDATED, load); };
  }, [signedIn, isPlatformAdmin, isCollegeAdmin, pathname]);

  // Account menu: closes on navigation, outside click and Escape.
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLSpanElement>(null);
  useEffect(() => { setMenuOpen(false); }, [pathname]);
  useEffect(() => {
    if (!menuOpen) return;
    const onDown = (e: PointerEvent) => { if (!menuRef.current?.contains(e.target as Node)) setMenuOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setMenuOpen(false); };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("pointerdown", onDown); document.removeEventListener("keydown", onKey); };
  }, [menuOpen]);

  const close = useCallback(() => setOpen(false), []);
  const onSignedIn = useCallback(() => {
    setOpen(false);
    setSignedIn(true);
    // Everyone lands on their home after signing in: a student on My profile, an admin or
    // college admin on their console (same targets as defaultLanding on the /login page).
    fetch("/api/session", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { roles?: string[] } | null) => {
        const rs = d?.roles ?? [];
        setRoles(rs);
        if (rs.some((r) => PLATFORM_ADMIN_ROLES.includes(r))) router.push("/admin");
        else if (rs.some((r) => COLLEGE_ADMIN_ROLES.includes(r))) router.push("/college-admin");
        else router.push("/profile");
      })
      .catch(() => router.push("/profile"));
  }, [router]);

  if (signedIn) {
    const label = percent === null ? "My account" : `My account, profile ${percent}% complete`;
    return (
      <>
        <NotificationBell />
        <span className={m.wrap} ref={menuRef}>
          {/* 3D avatar; opens the account menu (profile completion is shown inside the menu). */}
          <button type="button" className={className} data-signed-in aria-label={label} title={label}
            aria-haspopup="menu" aria-expanded={menuOpen} onClick={() => setMenuOpen((o) => !o)}>
            <span data-avatar aria-hidden><Avatar3D /></span>
          </button>
          {menuOpen && (
            <div className={m.menu} role="menu" aria-label="My account">
              {percent !== null && (
                <Link href="/profile" className={m.head} role="menuitem">
                  <span style={{ flex: 1 }}>
                    <strong>{percent >= 100 ? "Profile complete" : `Profile ${percent}% complete`}</strong>
                    <small>{percent >= 100 ? "Ready to auto-fill forms" : "Finish it to auto-fill more forms"}</small>
                    <span className={m.bar}><span style={{ width: `${percent}%` }} /></span>
                  </span>
                </Link>
              )}
              {isPlatformAdmin && (
                <>
                  <Link href="/admin" className={m.item} role="menuitem"><Shield aria-hidden />Admin console</Link>
                  <div className={m.sep} />
                </>
              )}
              {isCollegeAdmin && (
                <>
                  <Link href="/college-admin" className={m.item} role="menuitem"><Shield aria-hidden />College dashboard</Link>
                  <div className={m.sep} />
                </>
              )}
              {isCollegeAdmin ? (
                // Account settings are the student self-service page (blocked for this role by middleware anyway) — a
                // college admin's equivalent "my data, with an update button" is their institution's own profile.
                <Link href="/college-admin/profile" className={m.item} role="menuitem"><LayoutDashboard aria-hidden />College profile</Link>
              ) : !isPlatformAdmin && (
                // A platform admin manages *other* accounts from the admin console above; there's no separate
                // self-service "my account" page for them yet, so this item is student-only.
                <Link href="/profile/account" className={m.item} role="menuitem"><Settings aria-hidden />Account settings</Link>
              )}
              {!isPlatformAdmin && !isCollegeAdmin && (
                <>
                  <Link href="/profile" className={m.item} role="menuitem"><UserRound aria-hidden />My profile{percent !== null && percent < 100 && <span className={m.tag}>{percent}%</span>}</Link>
                  <Link href="/wallet" className={m.item} role="menuitem"><Wallet aria-hidden />Wallet</Link>
                </>
              )}
              <Link href="/notifications" className={m.item} role="menuitem"><Bell aria-hidden />Notifications</Link>
              <div className={m.sep} />
              <form action={logoutAction}>
                <button type="submit" className={`${m.item} ${m.danger}`} role="menuitem"><LogOut aria-hidden />Sign out</button>
              </form>
            </div>
          )}
        </span>
      </>
    );
  }
  return (
    <>
      <button type="button" className={className} onClick={() => setOpen(true)} aria-haspopup="dialog">Login</button>
      {open && <AuthModal open={open} next="/" onClose={close} onSignedIn={onSignedIn} />}
    </>
  );
}

/** Shaded "3D" avatar: a glossy disc with a lit head and shoulders. Gradient ids are fixed: only one avatar renders. */
function Avatar3D() {
  return (
    <svg width="42" height="42" viewBox="0 0 42 42" aria-hidden>
      <defs>
        <radialGradient id="av-bg" cx="35%" cy="28%" r="80%">
          <stop offset="0" stopColor="#c7d7ff" /><stop offset=".55" stopColor="#6d8dff" /><stop offset="1" stopColor="#3b4fd8" />
        </radialGradient>
        <radialGradient id="av-skin" cx="38%" cy="32%" r="75%">
          <stop offset="0" stopColor="#ffe3cc" /><stop offset=".6" stopColor="#f2b48c" /><stop offset="1" stopColor="#c9835a" />
        </radialGradient>
        <linearGradient id="av-hair" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4a3b36" /><stop offset="1" stopColor="#1f1715" />
        </linearGradient>
        <radialGradient id="av-shirt" cx="40%" cy="20%" r="90%">
          <stop offset="0" stopColor="#ffb08a" /><stop offset=".55" stopColor="#ff7a45" /><stop offset="1" stopColor="#d9531f" />
        </radialGradient>
        <linearGradient id="av-gloss" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".55" /><stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <clipPath id="av-clip"><circle cx="21" cy="21" r="20" /></clipPath>
      </defs>
      <circle cx="21" cy="21" r="20" fill="url(#av-bg)" />
      <g clipPath="url(#av-clip)">
        {/* shoulders, then neck shadow */}
        <path d="M5 44c0-9 7-14.5 16-14.5S37 35 37 44z" fill="url(#av-shirt)" />
        <path d="M17.5 26h7v4.5c-1 1.6-6 1.6-7 0z" fill="#c9835a" />
        {/* head, ears and hair */}
        <ellipse cx="12.6" cy="19" rx="1.6" ry="2.2" fill="#e5a07a" />
        <ellipse cx="29.4" cy="19" rx="1.6" ry="2.2" fill="#e5a07a" />
        <ellipse cx="21" cy="18.5" rx="8.2" ry="9" fill="url(#av-skin)" />
        <path d="M12.6 17.5c-.4-6 3.6-9.6 8.6-9.6 5.2 0 8.8 3.4 8.2 9.4-1.6-3-4.4-4.6-8.4-4.6-4 0-6.8 1.6-8.4 4.8z" fill="url(#av-hair)" />
        <ellipse cx="18" cy="15.5" rx="3" ry="1.6" fill="#fff" opacity=".35" />
      </g>
      <ellipse cx="21" cy="9.5" rx="14" ry="8" fill="url(#av-gloss)" />
      <circle cx="21" cy="21" r="19.5" fill="none" stroke="#fff" strokeOpacity=".7" />
    </svg>
  );
}
