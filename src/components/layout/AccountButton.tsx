"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { AuthModal } from "./AuthModal";
import { NotificationBell } from "./NotificationBell";

/**
 * Header sign-in button. Signed out: "Login" opens the sign-in / sign-up popup. Signed in: the notification bell
 * and "My account" (the bell lives here so signed-out visitors never request an inbox).
 * Server HTML renders "Login" (pages stay static), then /api/session decides; re-checked on navigation.
 */
export function AccountButton({ className }: { className?: string }) {
  const [signedIn, setSignedIn] = useState(false);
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

  const close = useCallback(() => setOpen(false), []);
  const onSignedIn = useCallback(() => {
    setOpen(false);
    setSignedIn(true);
    router.refresh(); // pick up signed-in state on the current page
  }, [router]);

  if (signedIn) {
    return (
      <>
        <NotificationBell />
        {/* Icon-only on phones (Header.module.css), so the signed-in header fits a 360px screen. */}
        <Link href="/account" className={className} data-signed-in aria-label="My account">
          <span data-label>My account</span>
          <svg data-icon width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
            <circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" />
          </svg>
        </Link>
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
