import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs, Container, Stat } from "@/components/ui";
import { ApplyButton } from "@/components/shortlist/Apply";
import { Monogram } from "@/components/college/Monogram";
import { CollegeCover, PlacementBand, RankingCards } from "@/components/college/CollegeCover";
import { SectionTabs } from "@/components/college/SectionTabs";
import {
  AdmissionSteps, AlumniList, CampusMap, CourseFees, CutoffTable, DetailSection, Faq, FacultyList,
  HostelList, InstitutionDataReport, PlacementChart, RatingBreakdown, SideBox,
} from "@/components/college/CollegeSections";
import { getRealCollege, getKnownCollegeSlugs, type RealCollege } from "@/lib/college-detail";
import { getHome } from "@/lib/api";
import { KNOWN_LOGOS } from "@/lib/data/known-logos";
import { rupees } from "@/lib/format";
import s from "./college.module.css";

type Props = { params: Promise<{ slug: string }> };

/** ISR: pre-build a representative set of real colleges (getKnownCollegeSlugs), build the rest on first request, refresh every hour. */
export const revalidate = 3600;
export async function generateStaticParams() {
  return (await getKnownCollegeSlugs()).map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = await getRealCollege((await params).slug);
  if (!c) return {};
  const place = [c.districtName, c.stateName].filter(Boolean).join(", ");
  const headlineRank = c.rankings[0];
  return {
    title: `${c.name}${place ? `, ${place}` : ""}${headlineRank ? ` — ${headlineRank.body} ${headlineRank.gradeOrRank}` : ""}`,
    description: `${c.name}: courses and fees, admissions, placements and ratings. Apply with one form.`,
    alternates: { canonical: `/college/${c.slug}` },
  };
}

/** Only the tabs with real data for this specific college -- never show a tab leading to an empty section. */
function buildTabs(c: RealCollege, faqCount: number) {
  const hasCutoff = c.courses.some((p) => p.qualifyingExams.length > 0);
  const checks: [id: string, label: string, present: boolean][] = [
    ["info", "About", true],
    ["courses", "Courses and fees", c.courses.length > 0],
    ["cutoff", "Cutoff", hasCutoff],
    ["placements", "Placements", c.placements.length > 0],
    ["rankings", "Rankings", c.rankings.length > 0],
    ["admission", "Admission process", c.admissionSteps.length > 0],
    ["people", "Faculty and alumni", c.faculty.length > 0 || c.alumni.length > 0],
    ["hostels", "Hostels", c.hostels.length > 0],
    ["institution-data", "Institution data", c.facultyReports.length > 0 || c.financials.length > 0],
    ["reviews", "Ratings", c.averageRating != null || c.reviewCount > 0],
    ["faq", "Q&A", faqCount > 0],
  ];
  return checks.filter(([, , present]) => present).map(([id, label]) => [id, label] as const);
}

function buildFaq(c: RealCollege): { q: string; a: string }[] {
  const items: { q: string; a: string }[] = [];
  const tuitionCourse = c.courses.find((p) => p.feeByYear.length > 0);
  const fee = tuitionCourse?.feeByYear.find((f) => f.component?.toUpperCase() === "TUITION") ?? tuitionCourse?.feeByYear[0];
  if (tuitionCourse && fee) {
    items.push({ q: `What is the fee for ${tuitionCourse.name} at ${c.name}?`, a: `Tuition is ${rupees(fee.amountPaise)} per year (${fee.academicYear}).` });
  }
  const examCodes = Array.from(new Set(c.courses.flatMap((p) => p.qualifyingExams.map((e) => e.examCode))));
  if (examCodes.length > 0) items.push({ q: "Which exam do I need for admission?", a: `${examCodes.join(" or ")}. Check the Cutoff tab for the exact exam this course requires.` });
  const placedCohort = c.placements.find((p) => p.medianSalaryPaise != null);
  if (placedCohort) items.push({ q: "What is the placement package?", a: `Median package of ${rupees(placedCohort.medianSalaryPaise)} for ${placedCohort.academicYear}, reported via an official disclosure.` });
  if (c.ownership) items.push({ q: `Is ${c.name} government or private?`, a: `${c.name} is a ${c.ownership.replace(/_/g, " ").toLowerCase()} institution${c.establishedYear ? `, established in ${c.establishedYear}` : ""}.` });
  return items;
}

export default async function CollegePage({ params }: Props) {
  const c = await getRealCollege((await params).slug);
  if (!c) notFound();
  const home = await getHome();
  const place = [c.districtName, c.stateName].filter(Boolean).join(", ");
  const faq = buildFaq(c);
  const tabs = buildTabs(c, faq.length);
  const hasCutoff = c.courses.some((p) => p.qualifyingExams.length > 0);
  const hasPeople = c.faculty.length > 0 || c.alumni.length > 0;
  const hasInstitutionData = c.facultyReports.length > 0 || c.financials.length > 0;
  const hasRatings = c.averageRating != null || c.reviewCount > 0;
  const crumbs = [{ name: "Home", href: "/" }, { name: "Colleges", href: "/colleges" }, { name: c.name }];

  return (
    <>
      <Container>
        <Breadcrumbs items={crumbs} />
        <CollegeCover college={c} />
      </Container>
      <SectionTabs tabs={tabs} />

      <Container className={s.grid}>
        <div className={s.main}>
          <DetailSection id="info" title={`About ${c.name}`} icon="info">
            <div className={s.stats}>
              <Stat label="Courses listed" value={String(c.courses.length)} />
              <Stat label="Rankings" value={String(c.rankings.length)} tone="blue" />
              <Stat label="Rating" value={c.averageRating != null ? `${c.averageRating.toFixed(1)} / 5` : "—"} tone="green" />
            </div>
            <div className={s.about}>
              <p>
                {c.name} is a {c.ownership ? c.ownership.replace(/_/g, " ").toLowerCase() : ""} institution{place ? ` in ${place}` : ""}
                {c.establishedYear ? `, established in ${c.establishedYear}` : ""}.
                {c.courses.length > 0 && ` It offers ${c.courses.length} programme${c.courses.length > 1 ? "s" : ""}.`}
              </p>
              {c.websiteUrl && <p><a href={c.websiteUrl} target="_blank" rel="noopener noreferrer">{c.websiteUrl}</a></p>}
            </div>
          </DetailSection>

          {c.courses.length > 0 && (
            <DetailSection id="courses" title="Courses and fees" icon="cap"><CourseFees college={c} /></DetailSection>
          )}
          {hasCutoff && (
            <DetailSection id="cutoff" title="Cutoff" icon="chart" tone="amber"><CutoffTable college={c} /></DetailSection>
          )}
          {c.placements.length > 0 && (
            <DetailSection id="placements" title="Placements" icon="briefcase" tone="green"><PlacementBand college={c} /><PlacementChart college={c} /></DetailSection>
          )}
          {c.rankings.length > 0 && (
            <DetailSection id="rankings" title="Rankings" icon="award" tone="blue"><RankingCards college={c} /></DetailSection>
          )}
          {c.admissionSteps.length > 0 && (
            <DetailSection id="admission" title="Admission process" icon="info"><AdmissionSteps college={c} /></DetailSection>
          )}
          {hasPeople && (
            <DetailSection id="people" title="Faculty and alumni" icon="award">
              {c.faculty.length > 0 && <FacultyList college={c} />}
              {c.faculty.length > 0 && c.alumni.length > 0 && <div style={{ marginTop: 16 }} />}
              {c.alumni.length > 0 && <AlumniList college={c} />}
            </DetailSection>
          )}
          {c.hostels.length > 0 && (
            <DetailSection id="hostels" title="Hostels" icon="info"><HostelList college={c} /></DetailSection>
          )}
          {hasInstitutionData && (
            <DetailSection id="institution-data" title="Institution data" icon="chart" tone="blue">
              <InstitutionDataReport college={c} />
            </DetailSection>
          )}
          {hasRatings && (
            <DetailSection id="reviews" title="Ratings" icon="award" tone="amber">
              <RatingBreakdown college={c} />
              <p className={s.note}>Only verified students and alumni can review. Each review is checked against an enrolment record before it is published.</p>
            </DetailSection>
          )}
          {faq.length > 0 && <DetailSection id="faq" title="Questions students ask" icon="chat"><Faq items={faq} /></DetailSection>}
        </div>

        <aside className={s.side}>
          <CampusMap college={c} />
          <div className={s.cta}>
            <span className="eyebrow tone-green">Free counselling</span>
            <h3>Not sure {c.name} is the right fit?</h3>
            <p className="mute">An advisor can compare it with colleges at your rank and budget.</p>
            <ApplyButton variant="success">Talk to an advisor</ApplyButton>
          </div>
          {c.similar.length > 0 && (
            <SideBox title="Similar colleges">
              <ul className={s.near}>
                {c.similar.map((x) => (
                  <li key={x.id}>
                    <Link href={`/college/${x.slug}`}>
                      <Monogram text={x.name.slice(0, 2).toUpperCase()} size="xs" logo={KNOWN_LOGOS[x.slug]} />
                      <span>{x.name}{x.cityName ? `, ${x.cityName}` : ""}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </SideBox>
          )}
          <SideBox title="Latest updates" icon="bell">
            <ul className={s.updates}>
              {home.news.slice(0, 5).map((n) => <li key={n.slug}><Link href={`/news/${n.slug}`}><b>{n.title}</b><span className="num">{n.date}</span></Link></li>)}
            </ul>
          </SideBox>
        </aside>
      </Container>
    </>
  );
}
