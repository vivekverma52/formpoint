import type { CSSProperties } from "react";
import { Container, Rail, Section } from "@/components/ui";
import { ApplyButton } from "@/components/shortlist/Apply";
import { SearchBox } from "@/components/layout/SearchBox";
import { ExamCard, NewsCard, StudyPlanCard, ToolCard } from "@/components/home/HomeCards";
import { AnnouncementTicker } from "@/components/home/AnnouncementTicker";
import { FormsBoard, groupDeadlines } from "@/components/home/FormsBoard";
import { CalendarBackdrop } from "@/components/home/CalendarBackdrop";
import grid from "@/components/home/HomeCards.module.css";
import { CouponTickets } from "@/components/home/CouponTickets";
import { HubBanner } from "@/components/home/HubBanner";
import { UniversityExplorer } from "@/components/home/UniversityExplorer";
import tickets from "@/components/home/CouponTickets.module.css";
import { getAllColleges, getCollegeIndex, getCouponColleges, getHome } from "@/lib/api";
import { getFormItems } from "@/lib/exams";
<<<<<<< HEAD
import { STREAMS } from "@/lib/data/sample";
import { daysFrom } from "@/lib/format";
=======
import { getHomeContent, getNewsList } from "@/lib/content";
import { getPartnerColleges } from "@/lib/directory";
import { COLLEGES, COUPON_COLLEGES, COURSES, STREAMS, type CouponCollege } from "@/lib/data/sample";
import { collegesHref } from "@/lib/filters";
import type { College, CutoffUnit, Exam, ExamKey, NewsItem, Scholarship } from "@/lib/types";
import type { ContentExamTeaser, ContentScholarshipTeaser, NewsArticle, PartnerCollegeSummary } from "@/lib/backend/types";
>>>>>>> 3029c3b7f3a9d37ea824f5ae11a014ce0ab35d0b
import s from "./home.module.css";

/** Home is ISR: rebuilt at most hourly, or on demand via revalidateTag from the CMS. */
export const revalidate = 3600;

const toExam = (t: ContentExamTeaser): Exam => ({
  key: t.key as ExamKey, fullName: t.fullName, conductedBy: t.conductedBy ?? "",
  date: t.examDate ?? "", unit: (t.unit as CutoffUnit) ?? "rank", acceptedBy: Number(t.acceptedBy) || 0,
});
const toScholarship = (t: ContentScholarshipTeaser): Scholarship => ({
  name: t.name, by: t.byText ?? "", amount: t.amount ?? "", per: t.per ?? "", eligibility: t.eligibility ?? "",
});
const toNewsItem = (n: NewsArticle): NewsItem => ({
  slug: n.slug, category: n.category ?? "News", title: n.title, date: n.publishedAt ? n.publishedAt.slice(0, 10) : "", live: n.live,
});
/** A real partner college with at least one live, redeemable coupon -- GET /colleges/partners, not the CMS's cosmetic coupon cards (those carry no real discount or institution id). */
const toCouponCollege = (c: PartnerCollegeSummary): CouponCollege => {
  const courseNames = [...new Set(c.coupons.map((cp) => cp.courseName ?? "All courses"))];
  return {
    id: c.id, slug: c.slug, name: c.name, city: c.stateName ?? "",
    short: c.shortName || c.name.split(" ").map((w) => w[0]).join("").slice(0, 6).toUpperCase(),
    logo: `/logos/${c.slug}.png`,
    courses: courseNames, couponCourses: courseNames, // every course here already has a live coupon, by construction of GET /colleges/partners
  };
};

export default async function HomePage() {
<<<<<<< HEAD
  const [home, index, forms, allColleges, coupons] = await Promise.all([getHome(), getCollegeIndex(), getFormItems(), getAllColleges(), getCouponColleges()]);
  const hub = groupDeadlines(forms.items);
  // Exams: upcoming first (soonest first), then ones already held (most recent first).
  const exams = home.exams
    .map((e) => ({ e, d: daysFrom(e.date) }))
    .sort((a, b) => (a.d < 0) !== (b.d < 0) ? (a.d < 0 ? 1 : -1) : a.d < 0 ? b.d - a.d : a.d - b.d)
    .map(({ e }) => e);
=======
  const [home, index, forms, cms, liveNews, partners] = await Promise.all([getHome(), getCollegeIndex(), getFormItems(), getHomeContent(), getNewsList(10), getPartnerColleges()]);
  const couponColleges = partners.length ? partners.map(toCouponCollege) : COUPON_COLLEGES;

  // CMS-driven where OPS has set it; sample data fills anything OPS hasn't populated yet.
  const ticker = cms?.config.tickerText || "Admissions 2027 are open. Apply to several colleges with one form and track every application in one place.";
  const heroLine1 = cms?.config.heroLine1 || "One Platform . Every Stream";
  const heroLine2 = cms?.config.heroLine2 || "A Future Without Limits";
  const cmsFeatured = cms?.featured.collegeSlugs.length
    ? cms.featured.collegeSlugs.map((slug) => COLLEGES.find((c) => c.slug === slug)).filter((c): c is College => Boolean(c))
    : [];
  const featured = cmsFeatured.length ? cmsFeatured : home.featured;
  const activeExams = cms?.exams.filter((e) => e.active) ?? [];
  const examTeasers = activeExams.length ? activeExams.map(toExam) : home.exams;
  const activeScholarships = cms?.scholarships.filter((sc) => sc.active) ?? [];
  const scholarshipTeasers = activeScholarships.length ? activeScholarships.map(toScholarship) : home.scholarships;
  const newsItems = liveNews.length ? liveNews.map(toNewsItem) : home.news;

  const tabs = await Promise.all(
    COURSES.filter((c) => ["B.Tech", "MBA", "MBBS", "BA LLB", "B.Com", "BBA"].includes(c.key)).map(async (c) => ({ key: c.key, colleges: await getTopColleges(c.key) })),
  );
>>>>>>> 3029c3b7f3a9d37ea824f5ae11a014ce0ab35d0b

  return (
    <>
      <section className={s.hero}>
        <AnnouncementTicker>
          <span>{ticker}</span>
          <ApplyButton variant="ghost" size="sm" className={s.stripCta}>{cms?.config.tickerCtaLabel || "Talk to an advisor free"}</ApplyButton>
        </AnnouncementTicker>
        <Container className={s.heroIn}>
          <h1 className={s.h1}>{heroLine1}<br /><span>{heroLine2}</span></h1>
          <SearchBox index={index} variant="hero" placeholder="Try “IIT Bombay”, “MBA in Bengaluru” or “Chennai”" />
          <div className={s.heroCtas}>
            <ApplyButton variant="success">Get free counselling</ApplyButton>
          </div>
        </Container>
        <Container className={s.ticker}>
          <Rail label="Latest admission news" itemMinWidth={260} autoplayMs={4500} showDots>
            {newsItems.map((n) => <NewsCard key={n.slug} item={n} />)}
          </Rail>
        </Container>
      </section>

      {/* Right after the first screen: open forms first, then streams. */}
      <Section id="deadlines" title="Opportunity Hub" divider={false} className={s.formsSection} header={
        <HubBanner id="deadlines" title="Opportunity Hub" eyebrow={{ label: "Live updates", live: true }} icons={["clock", "bell"]}>
          <ul className={s.hubStats} aria-label="Forms by status">
            <li data-tone="closing"><b>{hub.closing.length}</b> closing soon</li>
            <li data-tone="upcoming"><b>{hub.upcoming.length}</b> upcoming</li>
            <li data-tone="closed"><b>{hub.closed.length}</b> recently closed</li>
          </ul>
        </HubBanner>
      }>
        <CalendarBackdrop />
        <FormsBoard deadlines={forms.items} limit={4} />
      </Section>

      {/* Explore Stream, then Plan your admission, with equal padding above and below each. */}
      <div className={s.duo}>
      <Section id="plans" title="Explore stream" divider={false} className={s.duoSec} header={
        <HubBanner id="plans" title="Discover Your Path" eyebrow={{ label: "Explore" }} icons={["compass", "cap"]}
          steps={["Your Dreams", "Your Direction", "Your Future"]} />
      }>
        <div className={grid.plans}>
          {STREAMS.map((st) => <StudyPlanCard key={st.key} stream={st.key} label={st.label} collegeCount={st.collegeCount} />)}
        </div>
      </Section>

      <Section id="tools" title="Plan your admission" divider={false} className={s.duoSec} header={
        <HubBanner id="tools" title="Plan your admission" eyebrow={{ label: "Plan" }} icons={["target", "trophy"]}
          steps={["Predict", "Compare", "Apply"]} />
      }>
        <div className={grid.grid5}>
          <ToolCard href="/predictor" title="College predictor" description="See where your rank gets you, by category." icon="target" tone="blue" />
          <ToolCard href="/predictor?mode=rank" title="Rank predictor" description="Turn JEE Main marks into an expected rank." icon="calculator" tone="green" />
          <ToolCard href="/rankings" title="Rankings, side by side" description="Four agencies in one table, by stream and zone." icon="trophy" tone="blue" />
          <ToolCard href="/compare" title="Compare colleges" description="Fees, packages and payback for up to three." icon="compare" tone="amber" />
          <ToolCard href="/shortlist" title="One-form apply" description="Shortlist colleges and apply to all at once." icon="form" tone="red" />
        </div>
        {/* Dotted trail under the tools: one ring per card, in the card's colour. */}
        <div className={s.trail} aria-hidden>
          <svg viewBox="0 0 1000 60" preserveAspectRatio="none" fill="none">
            <path d="M-110 -430 C -95 -250, -45 -10, 30 22 C 55 31, 80 30, 100 30 S 200 18, 300 30 S 400 52, 500 30 S 600 8, 700 30 S 800 52, 900 30 S 1000 0, 1060 -90" />
          </svg>
          {(["blue", "green", "blue", "amber", "red"] as const).map((tone, i) => (
            <span key={i} className={s.node} style={{ left: `${10 + i * 20}%`, "--_c": `var(--${tone})` } as CSSProperties} />
          ))}
        </div>
      </Section>
      </div>

      <Section id="courses" title="College forms with coupons" header={
        <HubBanner id="courses" title="College forms with coupons" eyebrow={{ label: "Exclusive coupons" }} icons={["ticket", "percent"]}
          steps={["Pick a college", "Choose a course", "Apply with coupon"]} />
      }>
        {/* E<p className={tickets.intro}>Choose a course on the ticket. Only courses the coupon covers get the discount.</p> */}
<<<<<<< HEAD
        <CouponTickets colleges={coupons} />
      </Section>

      <Section id="universities" title="Top universities in India" header={
        <HubBanner id="universities" title="Top universities in India" eyebrow={{ label: "NIRF leaders by stream" }} icons={["award", "cap"]}
          steps={["Filter", "Shortlist", "Compare"]} />
      }>
        <UniversityExplorer colleges={allColleges} />
      </Section>

      <Section id="exams" title="Top entrance exams" header={
        <HubBanner id="exams" title="Top entrance exams" eyebrow={{ label: "Calendar · dates tentative" }} icons={["clock", "target"]}
          steps={["Pick an exam", "Check cutoffs", "Find colleges"]} />
      }>
        <div className={grid.grid4}>{exams.map((e) => <ExamCard key={e.key} exam={e} />)}</div>      </Section>
=======
        <CouponTickets colleges={couponColleges} />
      </Section>

      <Section id="universities" eyebrow="NIRF leaders by stream" title="Top universities in India" action={<Button href="/rankings" iconRight="arrowRight">Full rankings</Button>}>
        <Rail label="Top universities" itemMinWidth={230}>
          {featured.map((c) => <UniversityCard key={c.slug} college={c} monogram={<Monogram text={c.short} size="xl" />} />)}
        </Rail>
      </Section>

      <Section id="top" eyebrow="Ranked by NIRF" title="Course-wise top colleges">
        <CourseTabs tabs={tabs.map((t) => ({ key: t.key, href: collegesHref({ course: t.key }), panel: <RankTable colleges={t.colleges} /> }))} />
      </Section>

      <Section id="exams" eyebrow="Calendar · dates tentative" title="Top entrance exams" action={<Button href="/predictor" iconRight="arrowRight">College predictor</Button>}>
        <div className={grid.grid4}>{examTeasers.map((e) => <ExamCard key={e.key} exam={e} />)}</div>
      </Section>

      <Section id="scholarships" eyebrow="Money for college" eyebrowTone="green" title="Scholarships you can apply for" action={<Button href="/scholarships" iconRight="arrowRight">All scholarships</Button>}>
        <div className={grid.grid4}>{scholarshipTeasers.map((sc) => <ScholarshipCard key={sc.name} item={sc} />)}</div>
        <p className={s.note}>Amounts and eligibility as last published. Confirm the current rules on the National Scholarship Portal or AICTE before applying.</p>
      </Section>
>>>>>>> 3029c3b7f3a9d37ea824f5ae11a014ce0ab35d0b
    </>
  );
}
