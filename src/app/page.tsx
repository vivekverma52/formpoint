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
import { LiveRankingsExplorer } from "@/components/home/LiveRankingsExplorer";
import { getRef } from "@/lib/profile";
import { getRankings, getStreams } from "@/lib/rankings-live";
import tickets from "@/components/home/CouponTickets.module.css";
import { getAllColleges, getCollegeIndex, getCouponColleges, getHome } from "@/lib/api";
import { getFormItems } from "@/lib/exams";
import { STREAMS } from "@/lib/data/sample";
import { daysFrom } from "@/lib/format";
import s from "./home.module.css";

/** Home is ISR: rebuilt at most hourly, or on demand via revalidateTag from the CMS. */
export const revalidate = 3600;

export default async function HomePage() {
  const [home, index, forms, allColleges, coupons, ranked, streams, states] = await Promise.all([
    getHome(), getCollegeIndex(), getFormItems(), getAllColleges(), getCouponColleges(),
    getRankings({ rankingBody: "NIRF", page: 1, size: 5 }), getStreams(), getRef("states"),
  ]);
  const hub = groupDeadlines(forms.items);
  // Exams: upcoming first (soonest first), then ones already held (most recent first).
  const exams = home.exams
    .map((e) => ({ e, d: daysFrom(e.date) }))
    .sort((a, b) => (a.d < 0) !== (b.d < 0) ? (a.d < 0 ? 1 : -1) : a.d < 0 ? b.d - a.d : a.d - b.d)
    .map(({ e }) => e);

  return (
    <>
      <section className={s.hero}>
        <AnnouncementTicker>
          <span>Admissions 2027 are open. Apply to several colleges with one form and track every application in one place.</span>
          <ApplyButton variant="ghost" size="sm" className={s.stripCta}>Talk to an advisor free</ApplyButton>
        </AnnouncementTicker>
        <Container className={s.heroIn}>
          <h1 className={s.h1}>One Platform . Every Stream<br /><span>A Future Without Limits</span></h1>
          <SearchBox index={index} variant="hero" placeholder="Try “IIT Bombay”, “MBA in Bengaluru” or “Chennai”" />
          <div className={s.heroCtas}>
            <ApplyButton variant="success">Get free counselling</ApplyButton>
          </div>
        </Container>
        <Container className={s.ticker}>
          <Rail label="Latest admission news" itemMinWidth={260} autoplayMs={4500} showDots>
            {home.news.map((n) => <NewsCard key={n.slug} item={n} />)}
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
        <CouponTickets colleges={coupons} />
      </Section>

      <Section id="universities" title="Top universities in India" header={
        <HubBanner id="universities" title="Top universities in India" eyebrow={{ label: "NIRF leaders by stream" }} icons={["award", "cap"]}
          steps={["Filter", "Shortlist", "Compare"]} />
      }>
        {/* Live rankings (GET /colleges/rankings) once the API has data; the sample table until then. */}
        {ranked.ok
          ? <LiveRankingsExplorer initial={ranked.items} initialHasNext={ranked.hasNext} streams={streams} states={states} />
          : <UniversityExplorer colleges={allColleges} />}
      </Section>

      <Section id="exams" title="Top entrance exams" header={
        <HubBanner id="exams" title="Top entrance exams" eyebrow={{ label: "Calendar · dates tentative" }} icons={["clock", "target"]}
          steps={["Pick an exam", "Check cutoffs", "Find colleges"]} />
      }>
        <div className={grid.grid4}>{exams.map((e) => <ExamCard key={e.key} exam={e} />)}</div>      </Section>
    </>
  );
}
