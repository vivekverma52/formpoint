"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Bell, LayoutDashboard, LogOut, Shield, UserRound, Wallet } from "lucide-react";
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
    // Everyone lands on their home after signing in: a student on the account Overview, an admin or
    // college admin on their console (same targets as defaultLanding on the /login page).
    fetch("/api/session", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { roles?: string[] } | null) => {
        const rs = d?.roles ?? [];
        setRoles(rs);
        if (rs.some((r) => PLATFORM_ADMIN_ROLES.includes(r))) router.push("/admin");
        else if (rs.some((r) => COLLEGE_ADMIN_ROLES.includes(r))) router.push("/college-admin");
        else router.push("/account");
      })
      .catch(() => router.push("/account"));
  }, [router]);

  if (signedIn) {
    const label = percent === null ? "My account" : `My account, profile ${percent}% complete`;
    return (
      <>
        <NotificationBell />
        <span className={m.wrap} ref={menuRef}>
          {/* Avatar with the completion arc and the % underneath; opens the account menu. */}
          <button type="button" className={className} data-signed-in aria-label={label} title={label}
            aria-haspopup="menu" aria-expanded={menuOpen} onClick={() => setMenuOpen((o) => !o)}>
            <span data-ring data-full={percent !== null && percent >= 100 ? true : undefined} style={{ "--p": percent ?? 0 } as React.CSSProperties} aria-hidden>
              <span data-face>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                  <circle cx="12" cy="7.5" r="4.5" /><path d="M3.5 21c0-4.7 3.8-8 8.5-8s8.5 3.3 8.5 8z" />
                </svg>
              </span>
            </span>
            {percent !== null && <span data-pct aria-hidden>{percent}%</span>}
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
                // /account is the student self-service page (blocked for this role by middleware anyway) — a
                // college admin's equivalent "my data, with an update button" is their institution's own profile.
                <Link href="/college-admin/profile" className={m.item} role="menuitem"><LayoutDashboard aria-hidden />College profile</Link>
              ) : !isPlatformAdmin && (
                // A platform admin manages *other* accounts from the admin console above; there's no separate
                // self-service "my account" page for them yet, so this item is student-only.
                <Link href="/account" className={m.item} role="menuitem"><LayoutDashboard aria-hidden />My account</Link>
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
