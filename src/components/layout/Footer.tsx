import Link from "next/link";
import { COURSES, EXAMS, STREAMS } from "@/lib/data/sample";
import { collegesHref } from "@/lib/filters";
import { getExams } from "@/lib/exams";
import { seoSlug } from "@/lib/seo-paths";
import { FooterWordmark } from "./FooterWordmark";
import { Logo } from "./Header";
import s from "./Footer.module.css";

type Col = { title: string; links: { href: string; label: string }[] };

/**
 * Footer in two parts: a compact link grid (also an internal-linking hub for crawlers: every link is a real,
 * indexable URL) and a large striped "FormPoint" wordmark across the bottom (decorative).
 */
export async function Footer() {
  const realExams = await getExams();
  const topExamLinks = realExams && realExams.length > 0
    ? realExams.slice(0, 6).map((e) => ({ href: `/predictor?exam=${encodeURIComponent(e.code)}`, label: e.shortName || e.code }))
    : EXAMS.slice(0, 6).map((e) => ({ href: `/predictor?exam=${encodeURIComponent(e.key)}`, label: e.key }));
  const cols: Col[] = [
    { title: "Forms", links: [
      { href: "/forms#closing", label: "Closing soon" },
      { href: "/forms#upcoming", label: "Upcoming forms" },
      { href: "/forms#closed", label: "Closed forms" },
      { href: "/exams", label: "All exams" },
    ] },
    { title: "Top courses", links: COURSES.slice(0, 6).map((c) => ({ href: `/colleges/${seoSlug({ course: c.key })}`, label: `${c.key} colleges` })) },
    { title: "Streams", links: STREAMS.map((st) => ({ href: collegesHref({ stream: st.key }), label: st.label })) },
    { title: "Tools", links: [
      { href: "/predictor", label: "College predictor" },
      { href: "/predictor?mode=rank", label: "Rank predictor" },
      { href: "/rankings", label: "Rankings" },
      { href: "/compare", label: "Compare colleges" },
    ] },
    { title: "Top exams", links: topExamLinks },
    { title: "Explore", links: [
      { href: "/directory", label: "College directory" },
      { href: "/colleges", label: "Ranked colleges" },
      { href: "/category/engineering-technology", label: "Categories" },
      { href: "/exams", label: "Entrance exams" },
    ] },
    { title: "Account", links: [
      { href: "/login", label: "Sign in" },
      { href: "/register", label: "Create account" },
      { href: "/account", label: "My account" },
    ] },
    { title: "My FormPoint", links: [
      { href: "/profile", label: "My profile" },
      { href: "/profile/documents", label: "My documents" },
      { href: "/wallet", label: "Wallet & rewards" },
      { href: "/shortlist", label: "My applications" },
    ] },
  ];

  return (
    <footer className={s.footer}>
      <div className={s.top}>
        <div className={s.brand}>
          <Logo />
          <p>One platform for every stream: find colleges, track exam forms and apply with one profile.</p>
          <span className={s.copy}>© {new Date().getFullYear()} FormPoint. All rights reserved. Figures shown are sample data.</span>
        </div>
        <div className={s.grid}>
          {cols.map((c) => (
            <nav key={c.title} aria-label={c.title}>
              <h2 className={s.h}>{c.title}</h2>
              <ul>{c.links.map((l) => <li key={l.href + l.label}><Link href={l.href}>{l.label}</Link></li>)}</ul>
            </nav>
          ))}
        </div>
      </div>
      {/* Decorative wordmark: fine horizontal stripes fading downward. */}
      <FooterWordmark />
    </footer>
  );
}
