import type { Metadata } from "next";
import { RegisterForm } from "../AuthForms";
import s from "../auth.module.css";

export const metadata: Metadata = { title: "Create your account", robots: { index: false, follow: false } };

type Props = { searchParams: Promise<{ next?: string }> };

export default async function RegisterPage({ searchParams }: Props) {
  const { next } = await searchParams;
  return (
    <div className={s.page}>
      <section className={`${s.card} ${s.wide}`} aria-labelledby="register-title">
        <div className={s.head}>
          <h1 id="register-title">Create your account</h1>
          <p>One profile for every college and exam form. Free for students.</p>
        </div>
        <RegisterForm next={next ?? "/"} />
      </section>
    </div>
  );
}
