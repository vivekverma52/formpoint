import Link from "next/link";
<<<<<<< HEAD
import { Icon } from "@/components/ui";
import { COURSES, EXAMS } from "@/lib/data/sample";
=======
import { COURSES, EXAMS, STREAMS } from "@/lib/data/sample";
import { collegesHref } from "@/lib/filters";
import { getExams } from "@/lib/exams";
>>>>>>> 3029c3b7f3a9d37ea824f5ae11a014ce0ab35d0b
import { seoSlug } from "@/lib/seo-paths";
import { SITE } from "@/lib/site";
import { FooterWordmark } from "./FooterWordmark";
import { Logo } from "./Header";
import s from "./Footer.module.css";

type Col = { title: string; links: { href: string; label: string }[] };

/**
 * Full-width footer: brand + social, five short link columns (real, indexable URLs for crawlers),
 * a copyright line, and the large striped "FormPoint" wordmark across the bottom.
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
      { href: "/forms", label: "All forms" },
    ] },
    { title: "Top courses", links: COURSES.slice(0, 4).map((c) => ({ href: `/colleges/${seoSlug({ course: c.key })}`, label: `${c.key} colleges` })) },
    { title: "Top exams", links: EXAMS.slice(0, 4).map((e) => ({ href: `/predictor?exam=${encodeURIComponent(e.key)}`, label: e.key })) },
    { title: "Tools", links: [
      { href: "/predictor", label: "College predictor" },
      { href: "/predictor?mode=rank", label: "Rank predictor" },
      { href: "/compare", label: "Compare colleges" },
      { href: "/rankings", label: "Rankings" },
    ] },
<<<<<<< HEAD
=======
    { title: "Top exams", links: topExamLinks },
>>>>>>> 3029c3b7f3a9d37ea824f5ae11a014ce0ab35d0b
    { title: "Explore", links: [
      { href: "/directory", label: "College directory" },
      { href: "/colleges", label: "Ranked colleges" },
      { href: "/category/engineering-technology", label: "Categories" },
      { href: "/exams", label: "Entrance exams" },
      { href: "/scholarships", label: "Scholarships" },
    ] },
  ];

  return (
    <footer className={s.footer}>
      <div className={s.inner}>
        <div className={s.top}>
          <div className={s.brand}>
            <Logo />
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

          {cols.map((c) => (
            <nav key={c.title} aria-label={c.title}>
              <h2 className={s.h}>{c.title}</h2>
              <ul>{c.links.map((l) => <li key={l.href + l.label}><Link href={l.href}>{l.label}</Link></li>)}</ul>
            </nav>
          ))}
        </div>

        <p className={s.bottom}>© {new Date().getFullYear()} FormPoint. All rights reserved. Figures shown are sample data.</p>
      </div>

      {/* Large striped wordmark, edge to edge, showing only the top part of the letters (fading out at the
          cut), which is where the footer ends (decorative). */}
      <div className={s.mark}><FooterWordmark /></div>
      </footer>
  );
}
