import type { Metadata } from "next";
import { LoginForm } from "../AuthForms";
import s from "../auth.module.css";

export const metadata: Metadata = { title: "Sign in", robots: { index: false, follow: false } };

type Props = { searchParams: Promise<{ next?: string; error?: string }> };

/** Messages for a failed Google sign-in (set by /api/session/google and /login/google). */
const GOOGLE_ERRORS: Record<string, string> = {
  google_cancelled: "Google sign-in was cancelled. Try again or use your email.",
  google_unavailable: "Google sign-in isn't available right now. Please use your email instead.",
  google_blocked: "This account can't sign in right now. Please contact support.",
  google_failed: "Couldn't sign you in with Google. Please try again.",
};

export default async function LoginPage({ searchParams }: Props) {
  const { next, error } = await searchParams;
  const googleError = error ? GOOGLE_ERRORS[error] : undefined;
  return (
    <div className={s.page}>
      <section className={s.card} aria-labelledby="login-title">
        <div className={s.head}>
          <h1 id="login-title">Sign in</h1>
          <p>Track your applications and fill forms faster with your saved profile.</p>
        </div>
        {googleError && <p className={s.alert} role="alert">{googleError}</p>}
        <LoginForm next={next ?? "/"} />
      </section>
    </div>
  );
}
