import type { Metadata } from "next";
import type { CSSProperties } from "react";
import Link from "next/link";
import { Container, Icon, Rail, Section } from "@/components/ui";
import { ApplyButton } from "@/components/shortlist/Apply";
import { NewsCard, StudyPlanCard, ToolCard } from "@/components/home/HomeCards";
import { LiveFormsProvider } from "@/components/forms/LiveForms";
import { FormsBoard } from "@/components/home/FormsBoard";
import { LiveHubBanner } from "@/components/home/LiveHubBanner";
import { CalendarBackdrop } from "@/components/home/CalendarBackdrop";
import grid from "@/components/home/HomeCards.module.css";
import { CouponTickets } from "@/components/home/CouponTickets";
import { HubBanner } from "@/components/home/HubBanner";
import { LiveRankingsExplorer } from "@/components/home/LiveRankingsExplorer";
import { getCourseNames, getRankings, getStates, getStreamCounts, getStreams } from "@/lib/rankings-live";
import { getHome } from "@/lib/api";
import { getCouponList } from "@/lib/coupons";
import { getForms } from "@/lib/forms";
import { getHomeContent, getNewsList } from "@/lib/content";
import { STREAMS } from "@/lib/data/sample";
import type { NewsItem } from "@/lib/types";
import type { NewsArticle } from "@/lib/backend/types";
import { jsonLd, OG_BASE, siteJsonLd } from "@/lib/site";
import { TopRanked, type RankedSlide } from "@/components/home/TopRanked";
import { COLLEGE_PHOTOS } from "@/lib/data/college-photos";
import { programmeFor } from "@/lib/format";
import { FORMPOINT_RANKING, formpointRank } from "@/lib/formpoint-rank";
import s from "./home.module.css";

/** "Top colleges ranked by FormPoint": the FormPoint ranking, limited to colleges with a campus photo. */
const RANKED: RankedSlide[] = FORMPOINT_RANKING
  .filter((c) => COLLEGE_PHOTOS[c.slug])
  .map((c) => {
    // Same fee as the All streams table: the college's main programme.
    const fee = c.programmes.length ? programmeFor(c).feePerYear : 0;
    return {
      slug: c.slug, rank: formpointRank(c.slug) ?? 0, name: c.name, short: c.short, logo: c.logo, rating: c.rating,
      place: `${c.city}, ${c.state}`, city: c.city, ownership: c.ownership, stream: c.stream, nirf: c.nirf, established: c.established,
      feePerYear: fee > 0 ? fee : null, averageLpa: c.averageLpa,
      photo: COLLEGE_PHOTOS[c.slug]!,
    };
  });

/** Home is ISR: rebuilt at most hourly, or on demand via revalidateTag from the CMS. */
export const revalidate = 3600;

/** Title and description come from the root layout. */
export const metadata: Metadata = { alternates: { canonical: "/" }, openGraph: { type: "website", ...OG_BASE, url: "/" } };

const toNewsItem = (n: NewsArticle): NewsItem => ({
  slug: n.slug, category: n.category ?? "News", title: n.title, date: n.publishedAt ? n.publishedAt.slice(0, 10) : "", live: n.live,
});
export default async function HomePage() {
  const [home, forms, couponColleges, cms, liveNews, ranked, streams, states, courseNames, streamCounts] = await Promise.all([
    getHome(), getForms(), getCouponList(),
    getHomeContent(), getNewsList(10),
    getRankings({ rankingBody: "NIRF", page: 1 }), getStreams(), getStates(), getCourseNames(),
    getStreamCounts(),
  ]);

  // Real counts from college.institution_stream, falling back to the static placeholder
  // count only if the backend call failed outright (empty object) -- never silently mixing
  // real and fake numbers for the same card.
  const realStreamCounts: Record<string, number> = {
    Engineering: streamCounts.ENGINEERING ?? 0,
    Management: streamCounts.MANAGEMENT ?? 0,
    Medical: streamCounts.MEDICAL ?? 0,
    Law: streamCounts.LAW ?? 0,
    Commerce: (streamCounts.COMMERCE ?? 0) + (streamCounts.ARTS ?? 0),
  };
  const hasRealStreamCounts = Object.keys(streamCounts).length > 0;
  const liveStreams = STREAMS.map((st) => ({
    ...st,
    collegeCount: hasRealStreamCounts ? (realStreamCounts[st.key] ?? 0) : st.collegeCount,
  }));

  const heroLine1 = cms?.config.heroLine1 || "One Platform . Every Stream";
  const heroLine2 = cms?.config.heroLine2 || "A Future Without Limits";
  // Only these words of the headline get the colour gradient; the rest keeps the plain headline colours.
  const accent = (line: string) =>
    line.split(/\b(Platform|Limits)\b/i).map((part, i) => (i % 2 ? <span key={i} className={s.accent}>{part}</span> : part));

  const newsItems = liveNews.length ? liveNews.map(toNewsItem) : home.news;

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(siteJsonLd()) }} />
      <section className={s.hero}>
        <Container className={s.heroIn}>
          <h1 className={s.h1}>{accent(heroLine1)}<br /><span className={s.h1Sub}>{accent(heroLine2)}</span></h1>
          <div className={s.heroCtas}>
            <ApplyButton variant="secondary" iconLeft="chat" className={s.counsel}>Get free counselling</ApplyButton>
          </div>
        </Container>
        <Container className={s.ticker}>
          <div className={s.newsHead}>
            <span className={s.newsLabel}><i aria-hidden />Latest admission news</span>
            <span className={s.newsRule} aria-hidden />
            <Link href="/news" className={s.newsAll}>All news<Icon name="arrowRight" size={14} /></Link>
          </div>
          <Rail label="Latest admission news" itemMinWidth={260} autoplayMs={4500} showDots className={s.newsRail}>
            {newsItems.map((n) => <NewsCard key={n.slug} item={n} />)}
          </Rail>
        </Container>
      </section>

      <Section id="top-ranked" title="Top colleges ranked by FormPoint" divider={false} header={
        <HubBanner id="top-ranked" variant="plain" title="Top colleges ranked by FormPoint" eyebrow={{ label: "FormPoint ranking" }} />
      }>
        <TopRanked slides={RANKED} />
      </Section>

      {/* Banner counts and board share one live source: they update together, without a refresh. */}
      <LiveFormsProvider initial={forms}>
      <Section id="deadlines" title="Opportunity Hub" divider={false} className={s.formsSection} header={
        <LiveHubBanner id="deadlines" title="Opportunity Hub" statsClassName={s.hubStats} />
      }>
        <CalendarBackdrop />
        <FormsBoard limit={8} mergeClosing />
      </Section>
      </LiveFormsProvider>

      <div className={`${s.duo} grid-lines`}>
      <Section id="plans" title="Explore stream" divider={false} className={s.duoSec} header={
        <HubBanner id="plans" variant="plain" title="Discover Your Path"
          steps={["Your Dreams", "Your Direction", "Your Future"]} />
      }>
        <div className={grid.plans}>
          {liveStreams.map((st) => <StudyPlanCard key={st.key} stream={st.key} label={st.label} collegeCount={st.collegeCount} />)}
        </div>
      </Section>

      <Section id="tools" title="Plan your admission" divider={false} className={s.duoSec} header={
        <HubBanner id="tools" variant="plain" title="Plan your admission"
          steps={["Predict", "Compare", "Apply"]} />
      }>
        <div className={grid.grid5}>
          <ToolCard href="/predictor" title="College predictor" description="See where your rank gets you, by category." icon="target" tone="blue" />
          <ToolCard href="/predictor?mode=rank" title="Rank predictor" description="Turn JEE Main marks into an expected rank." icon="calculator" tone="green" />
          <ToolCard href="/rankings" prefetch title="Rankings, side by side" description="Four agencies in one table, by stream and zone." icon="trophy" tone="blue" />
          <ToolCard href="/compare" prefetch title="Compare colleges" description="Fees, packages and payback for up to three." icon="compare" tone="amber" />
          <ToolCard href="/shortlist" title="One-form apply" description="Shortlist colleges and apply to all at once." icon="form" tone="red" />
        </div>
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

      <Section id="courses" title="College forms with coupons" className={s.couponSection} header={
        <HubBanner id="courses" variant="plain" title="College forms with coupons"
          steps={["Pick a college", "Choose a course", "Apply with coupon"]} />
      }>
        <CalendarBackdrop />
        <CouponTickets colleges={couponColleges} />
      </Section>

      <Section id="universities" title="Top universities in India" className="grid-lines" header={
        <HubBanner id="universities" variant="plain" title="Top universities in India"
          steps={["Filter", "Shortlist", "Compare"]} />
      }>
        <LiveRankingsExplorer
          initial={ranked.ok ? ranked.items : []}
          initialTotal={ranked.ok ? ranked.totalCount : 0}
          streams={streams} states={states} courseNames={courseNames}
        />
      </Section>
    </>
  );
}
