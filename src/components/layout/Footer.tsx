import Link from "next/link";
import { Icon } from "@/components/ui";
import { COURSES, EXAMS, STREAMS } from "@/lib/data/sample";
import { collegesHref } from "@/lib/filters";
import { seoSlug } from "@/lib/seo-paths";
import { SITE } from "@/lib/site";
import { FooterWordmark } from "./FooterWordmark";
import { Logo } from "./Header";
import s from "./Footer.module.css";

type Col = { title: string; links: { href: string; label: string }[] };

/**
 * Footer card: brand + social on the left, a link grid on the right (also an internal-linking hub for
 * crawlers: every link is a real, indexable URL), a copyright row, and the large striped "FormPoint" wordmark.
 */
export function Footer() {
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
    { title: "Top exams", links: EXAMS.slice(0, 6).map((e) => ({ href: `/predictor?exam=${encodeURIComponent(e.key)}`, label: e.key })) },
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
      <div className={s.card}>
        <div className={s.inner}>
          {/* Brand and social on one line, so the links can sit in a single row on wide screens. */}
          <div className={s.brandRow}>
            <div className={s.brand}>
              <Logo />
              {/* <p>One platform for every stream: find colleges, track exam forms and apply with one profile.</p> */}
            </div>
            <ul className={s.social} aria-label="FormPoint on social media">
              {SITE.social.map((so) => (
                <li key={so.label}>
                  <a href={so.href} target="_blank" rel="noopener noreferrer" aria-label={`FormPoint on ${so.label}`} title={so.label}>
                    <Icon name={so.icon} size={16} />
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className={s.grid}>
            {cols.map((c) => (
              <nav key={c.title} aria-label={c.title}>
                <h2 className={s.h}>{c.title}</h2>
                <ul>{c.links.map((l) => <li key={l.href + l.label}><Link href={l.href}>{l.label}</Link></li>)}</ul>
              </nav>
            ))}
          </div>

          <div className={s.bottom}>
            <span>© {new Date().getFullYear()} FormPoint. All rights reserved. Figures shown are sample data.</span>
            <span>Made with <span className={s.heart} aria-label="love">♥</span> for students across India</span>
          </div>
        </div>

        {/* Large striped wordmark, edge to edge. It fills the height left over, so the whole footer fits one
            screen: tall screens show all of it, short ones crop the letter bottoms (decorative). */}
        <div className={s.mark}><FooterWordmark /></div>
      </div>
    </footer>
  );
}
