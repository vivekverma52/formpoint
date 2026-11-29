"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { AuthModal } from "./AuthModal";

/**
 * Header sign-in button. Signed out: "Login" opens the sign-in / sign-up popup. Signed in: "My account".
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

  if (signedIn) return <Link href="/account" className={className}>My account</Link>;
  return (
    <>
      <button type="button" className={className} onClick={() => setOpen(true)} aria-haspopup="dialog">Login</button>
      {open && <AuthModal open={open} next={pathname || "/"} onClose={close} onSignedIn={onSignedIn} />}
    </>
  );
}
