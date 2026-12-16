import Link from "next/link";
import s from "../ops.module.css";

export const metadata = { title: "Content" };

const PAGES = [
  { href: "/owner-dashboard/ops/content/home", label: "Homepage", desc: "Ticker, hero copy, and which sections show." },
  { href: "/owner-dashboard/ops/content/featured", label: "Featured", desc: "Featured colleges, course tabs, and tool cards." },
  { href: "/owner-dashboard/ops/content/news", label: "News", desc: "Articles — draft, edit, publish." },
  { href: "/owner-dashboard/ops/content/exam-teasers", label: "Exam teaser cards", desc: "Homepage exam summary cards." },
  { href: "/owner-dashboard/ops/content/deadlines", label: "Deadlines", desc: "Homepage deadline cards." },
  { href: "/owner-dashboard/ops/content/scholarship-teasers", label: "Scholarship teaser cards", desc: "Homepage scholarship summary cards." },
  { href: "/owner-dashboard/ops/content/categories", label: "Navigation categories", desc: "Category landing pages and their link lists." },
  { href: "/owner-dashboard/ops/content/predictor", label: "Predictor", desc: "Category relaxation rules and the JEE marks → percentile curve." },
  { href: "/owner-dashboard/ops/content/coupons", label: "Coupons", desc: "Homepage college forms with coupons marketing cards." },
];

/** Phase 4 — everything here replaces what used to be in-memory dummy state on the owner-dashboard shell. */
export default function ContentIndexPage() {
  return (
    <>
      <div className={s.title}><div><h1>Content</h1><p>What shows on the public site, now backed by real data.</p></div></div>
      <div className={s.tiles}>
        {PAGES.map((p) => (
          <Link key={p.href} href={p.href} className={s.tile}>
            <b>{p.label}</b>
            <span>{p.desc}</span>
          </Link>
        ))}
      </div>
    </>
  );
}
