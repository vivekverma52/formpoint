"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Bell, LayoutDashboard, LogOut, Shield, UserRound, Wallet } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { BrandLoader } from "@/components/ui";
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
  const [who, setWho] = useState<{ name: string | null; email: string | null }>({ name: null, email: null });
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
      .then((d: { signedIn?: boolean; roles?: string[]; name?: string | null; email?: string | null }) => {
        if (!live) return;
        setSignedIn(Boolean(d.signedIn));
        setRoles(d.roles ?? []);
        setWho({ name: d.name ?? null, email: d.email ?? null });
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
  // From the popup's success until the next page is ready.
  const [leaving, setLeaving] = useState(false);
  useEffect(() => { setLeaving(false); }, [pathname]);
  useEffect(() => {
    if (!leaving) return;
    const giveUp = window.setTimeout(() => setLeaving(false), 20_000);
    return () => window.clearTimeout(giveUp);
  }, [leaving]);
  const onSignedIn = useCallback(() => {
    setLeaving(true);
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
        {leaving && <BrandLoader label="Signing you in" />}
        <NotificationBell />
        <span className={m.wrap} ref={menuRef}>
          {/* Initials avatar; opens the account menu (profile completion is shown inside the menu). */}
          <button type="button" className={className} data-signed-in aria-label={label} title={label}
            aria-haspopup="menu" aria-expanded={menuOpen} onClick={() => setMenuOpen((o) => !o)}>
            <span data-avatar aria-hidden><InitialsAvatar initials={initialsOf(who.name, who.email)} /></span>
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
              {/* No "Account settings" item for students: those settings sit in My profile (below), so it only repeated it.
                  A college admin's equivalent "my data, with an update button" is their institution's own profile. */}
              {isCollegeAdmin && (
                <Link href="/college-admin/profile" className={m.item} role="menuitem"><LayoutDashboard aria-hidden />College profile</Link>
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

/** Up to two initials from the name ("Vivek Verma" → "VV"), else the email's first letter; null if neither. */
function initialsOf(name: string | null, email: string | null): string | null {
  const words = (name ?? "").trim().split(/\s+/).filter(Boolean);
  if (words.length) return (words.length > 1 ? words[0]![0]! + words[words.length - 1]![0]! : words[0]!.slice(0, 1)).toUpperCase();
  const e = email?.trim();
  return e ? e[0]!.toUpperCase() : null;
}

/** Glossy brand-gradient disc (blue → violet → orange) with the user's initials, or a person glyph before they load.
 * Gradient ids are fixed: only one avatar renders. */
function InitialsAvatar({ initials }: { initials: string | null }) {
  return (
    <svg width="42" height="42" viewBox="0 0 42 42" aria-hidden>
      <defs>
        <linearGradient id="av-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#2563eb" /><stop offset=".55" stopColor="#7c3aed" /><stop offset="1" stopColor="#ff7a45" />
        </linearGradient>
        <linearGradient id="av-gloss" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".45" /><stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <circle cx="21" cy="21" r="20" fill="url(#av-bg)" />
      <ellipse cx="21" cy="10" rx="14" ry="8" fill="url(#av-gloss)" />
      {initials ? (
        <text x="21" y="21" dy=".35em" textAnchor="middle" fill="#fff" fontFamily="inherit" fontWeight="700"
          fontSize={initials.length > 1 ? 15 : 17} letterSpacing=".02em">{initials}</text>
      ) : (
        <g fill="#fff">
          <circle cx="21" cy="16.5" r="5.5" />
          <path d="M10.5 31.5c1.4-5 5.6-8 10.5-8s9.1 3 10.5 8a14.5 14.5 0 0 1-21 0z" />
        </g>
      )}
      <circle cx="21" cy="21" r="19.5" fill="none" stroke="#fff" strokeOpacity=".7" />
    </svg>
  );
}
