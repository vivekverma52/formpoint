import type { Metadata } from "next";
import { ForgotPasswordForm } from "../AuthForms";
import s from "../auth.module.css";

export const metadata: Metadata = { title: "Reset your password", robots: { index: false, follow: false } };

export default function ForgotPasswordPage() {
  return (
    <div className={s.page}>
      <section className={s.card} aria-labelledby="forgot-title">
        <div className={s.head}>
          <h1 id="forgot-title">Forgot your password?</h1>
          <p>Enter your email and we&apos;ll send you a link to set a new one.</p>
        </div>
        <ForgotPasswordForm />
      </section>
    </div>
  );
}
