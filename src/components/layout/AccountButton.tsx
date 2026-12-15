"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Bell, LayoutDashboard, LogOut, UserRound, Wallet } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { logoutAction } from "@/app/(auth)/actions";
import { AuthModal } from "./AuthModal";
import m from "./AccountMenu.module.css";
import { NotificationBell } from "./NotificationBell";

/** Fired by profile forms after a successful save, so the header ring updates without a navigation. */
export const PROFILE_UPDATED = "fp:profile-updated";

/**
 * Header sign-in button. Signed out: "Login" opens the sign-in / sign-up popup. Signed in: the notification bell
 * and "My account" with a profile-completion ring (the bell lives here so signed-out visitors never request an inbox).
 * Server HTML renders "Login" (pages stay static), then /api/session decides; re-checked on navigation.
 */
export function AccountButton({ className }: { className?: string }) {
  const [signedIn, setSignedIn] = useState(false);
  const [percent, setPercent] = useState<number | null>(null);
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    let live = true;
    fetch("/api/session", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { signedIn: false }))
      .then((d: { signedIn?: boolean }) => { if (live) setSignedIn(Boolean(d.signedIn)); })
      .catch(() => undefined);
    return () => { live = false; };
  }, [pathname]);

  // Profile completion for the ring: on sign-in, on navigation, and after each profile save.
  useEffect(() => {
    if (!signedIn) { setPercent(null); return; }
    let live = true;
    const load = () => fetch("/api/session/progress", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { percent: null }))
      .then((d: { percent?: number | null }) => { if (live) setPercent(typeof d.percent === "number" ? d.percent : null); })
      .catch(() => undefined);
    load();
    window.addEventListener(PROFILE_UPDATED, load);
    return () => { live = false; window.removeEventListener(PROFILE_UPDATED, load); };
  }, [signedIn, pathname]);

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
    router.refresh(); // pick up signed-in state on the current page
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
              <Link href="/account" className={m.item} role="menuitem"><LayoutDashboard aria-hidden />My account</Link>
              <Link href="/profile" className={m.item} role="menuitem"><UserRound aria-hidden />My profile{percent !== null && percent < 100 && <span className={m.tag}>{percent}%</span>}</Link>
              <Link href="/wallet" className={m.item} role="menuitem"><Wallet aria-hidden />Wallet</Link>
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
      {open && <AuthModal open={open} next={pathname || "/"} onClose={close} onSignedIn={onSignedIn} />}
    </>
  );
}
