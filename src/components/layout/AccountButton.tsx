"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { AuthModal } from "./AuthModal";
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
        {/* Avatar with an orange completion arc and the % underneath. Name via aria-label/title. */}
        <Link href="/account" className={className} data-signed-in aria-label={label} title={percent === null ? "My account" : `My account · profile ${percent}% complete`}>
          <span data-ring data-full={percent !== null && percent >= 100 ? true : undefined} style={{ "--p": percent ?? 0 } as React.CSSProperties} aria-hidden>
            <span data-face>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                <circle cx="12" cy="7.5" r="4.5" /><path d="M3.5 21c0-4.7 3.8-8 8.5-8s8.5 3.3 8.5 8z" />
              </svg>
            </span>
          </span>
          {percent !== null && <span data-pct aria-hidden>{percent}%</span>}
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
