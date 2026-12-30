import type { Metadata } from "next";
import { isSignedIn } from "@/lib/backend/session";
import { LoginForm } from "../AuthForms";
import s from "../auth.module.css";
import { ConnectExtension } from "./ConnectExtension";
import { RememberConnect } from "./remember";

export const metadata: Metadata = { title: "Sign in to FormPoint", robots: { index: false, follow: false } };

/**
 * The small window the browser extension opens when a student who isn't signed in presses "Fill this form".
 * Signed out: the normal sign-in form, which comes back here. Signed in: connects the extension by itself; the
 * extension then closes this window and fills the student's form.
 */
export default async function ConnectExtensionPage() {
  if (await isSignedIn()) {
    return <div className={s.page}><section className={s.card} aria-live="polite"><ConnectExtension /></section></div>;
  }
  return (
    <div className={s.page}>
      <section className={s.card} aria-labelledby="connect-title">
        <div className={s.head}>
          <h1 id="connect-title">Sign in to FormPoint</h1>
          <p>We&apos;ll take you back and fill your form as soon as you&apos;re signed in.</p>
        </div>
        <RememberConnect />
        <LoginForm next="/connect-extension" />
      </section>
    </div>
  );
}
