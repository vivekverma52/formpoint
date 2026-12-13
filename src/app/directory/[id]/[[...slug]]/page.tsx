import type { Metadata } from "next";
import { Fragment, type ReactNode } from "react";
import { notFound, permanentRedirect } from "next/navigation";
import { Breadcrumbs, Container } from "@/components/ui";
<<<<<<< HEAD
import { ADMISSION_PROCESSES, STUDY_MODES, directoryCollegeHref, getCollegeCourses, getCollegeOffers, getCollegePlacements, getCollegeRankings, getDirectoryCollege, isVerified, ownershipLabel, typeLabel, type PlacementRow, type RankingEntry } from "@/lib/directory";
import { lakh, rupees } from "@/lib/format";
=======
import { ADMISSION_PROCESSES, STUDY_MODES, directoryCollegeHref, getCollegeCourses, getCollegeOffers, getCollegePlacements, getCollegeRankings, getDirectoryCollege, isVerified, ownershipLabel, typeLabel } from "@/lib/directory";
import { rupees } from "@/lib/format";
>>>>>>> 3029c3b7f3a9d37ea824f5ae11a014ce0ab35d0b
import type { CourseDetail, OfferSummary } from "@/lib/backend/types";

const RANKING_BODY_LABEL: Record<string, string> = { NAAC: "NAAC", NBA: "NBA", NIRF: "NIRF" };

/** First-year fee for the latest academic year, general category (sum of components). */
function firstYearFee(c: CourseDetail) {
  const years = [...new Set(c.feeByYear.map((f) => f.academicYear))].sort();
  const latest = years[years.length - 1];
  const rows = c.feeByYear.filter((f) => f.academicYear === latest && f.yearOfStudy === 1 && (!f.categoryCode || f.categoryCode === "GENERAL") && (f.quota === "GENERAL" || !f.quota));
  return rows.length ? { paise: rows.reduce((n, f) => n + f.amountPaise, 0), year: latest } : null;
}
const modeLabel = (m: string) => STUDY_MODES.find((x) => x.value === m)?.label ?? m;
const admissionLabel = (m: string) => ADMISSION_PROCESSES.find((x) => x.value === m)?.label ?? m;
const duration = (months: number | null) => (months ? (months % 12 === 0 ? `${months / 12} year${months === 12 ? "" : "s"}` : `${months} months`) : null);
function offerText(o: OfferSummary) {
  const amount = o.discountType === "PERCENT" ? `${o.discountValue}% off` : `${rupees(o.discountValue)} off`;
  const on = o.appliesTo === "REGISTRATION_FEE" ? "registration fee" : o.appliesTo === "FIRST_YEAR_FEE" ? "first-year fee" : "fees";
  return `${amount} ${on}${o.maxDiscountPaise ? ` (up to ${rupees(o.maxDiscountPaise)})` : ""}`;
}
import { ClaimButton } from "../../ClaimButton";
import { RegisterButton } from "@/components/checkout/RegisterButton";
import s from "../../directory.module.css";

type Props = { params: Promise<{ id: string; slug?: string[] }> };

/** Built on first visit, then cached for a day (88k pages: none are prebuilt). */
export const revalidate = 86400;
export async function generateStaticParams() { return []; }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const c = await getDirectoryCollege(id);
  if (!c) return {};
  const place = [c.districtName, c.stateName].filter(Boolean).join(", ");
  return {
    title: `${c.name}${place ? `, ${place}` : ""}`,
    description: `${c.name}: ${typeLabel(c.institutionType)}, ${ownershipLabel(c.ownership)}${place ? `, in ${place}` : ""}. AICTE-listed institution.`,
    alternates: { canonical: directoryCollegeHref(c) },
  };
}

export default async function DirectoryCollegePage({ params }: Props) {
  const { id, slug } = await params;
<<<<<<< HEAD
  const [c, courses, offers, rankings, placements] = await Promise.all([getDirectoryCollege(id), getCollegeCourses(id), getCollegeOffers(id), getCollegeRankings(id), getCollegePlacements(id)]);
=======
  const [c, courses, offers, rankings, placements] = await Promise.all([
    getDirectoryCollege(id), getCollegeCourses(id), getCollegeOffers(id), getCollegeRankings(id), getCollegePlacements(id),
  ]);
>>>>>>> 3029c3b7f3a9d37ea824f5ae11a014ce0ab35d0b
  if (!c) notFound();
  const canonical = directoryCollegeHref(c);
  // Old or missing slug → the one canonical URL (also fixes links shared before a rename).
  if (c.slug && slug?.[0] !== c.slug) permanentRedirect(canonical);

  const place = [c.districtName, c.stateName].filter(Boolean).join(", ");
  const facts: [string, ReactNode][] = [
    ["Type", typeLabel(c.institutionType)],
    ["Ownership", ownershipLabel(c.ownership)],
    ["Location", place || null],
    ["Address", [c.addressLine, c.pincode].filter(Boolean).join(" – ") || null],
    ["Established", c.establishedYear ?? null],
    ["Website", c.websiteUrl ? <a href={c.websiteUrl} target="_blank" rel="noopener noreferrer nofollow">{c.websiteUrl.replace(/^https?:\/\//, "")}</a> : null],
    ["Email", c.email ? <a href={`mailto:${c.email}`}>{c.email}</a> : null],
    ["Phone", c.phone ? <a href={`tel:${c.phone}`}>{c.phone}</a> : null],
  ];

  return (
    <Container>
      <Breadcrumbs items={[{ name: "Home", href: "/" }, { name: "College directory", href: "/directory" }, { name: c.shortName || c.name }]} />
      <section className={s.hero}>
        <span className={s.heroMono} aria-hidden>{(c.shortName || c.name).slice(0, 4).toUpperCase()}</span>
        <div className={s.heroBody}>
          <h1>{c.name}</h1>
          <span className={s.place}>{place}</span>
          <span className={s.tags}>
            <span className={s.tag}>{typeLabel(c.institutionType)}</span>
            <span className={s.tag}>{ownershipLabel(c.ownership)}</span>
            {isVerified(c.verificationStatus)
              ? <span className={`${s.tag} ${s.verified}`}>Verified by FormPoint</span>
              : <span className={s.tag}>Not yet verified</span>}
            {c.isPartner && <span className={`${s.tag} ${s.partner}`}>FormPoint partner</span>}
          </span>
        </div>
      </section>

      <div className={s.layout}>
        <div className={s.main}>
          <section className={s.panel} aria-labelledby="facts-title">
            <h2 id="facts-title">About this institution</h2>
            <dl className={s.facts}>
              {facts.filter(([, v]) => v !== null && v !== "").map(([k, v]) => (
                <Fragment key={k}><dt>{k}</dt><dd>{v}</dd></Fragment>
              ))}
            </dl>
          </section>
          {rankings.length > 0 && <Rankings rows={rankings} />}
          {placements.length > 0 && <Placements rows={placements} />}
          {offers.length > 0 && (
            <section className={s.panel} aria-labelledby="offers-title">
              <h2 id="offers-title">Offers through FormPoint</h2>
              <div className={s.offers}>
                {offers.map((o) => (
                  <div key={o.id} className={s.offer}>
                    <b>{offerText(o)}</b>
                    <span>{o.name}{o.validTo ? ` · valid till ${new Date(`${o.validTo}T00:00:00+05:30`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}` : ""}</span>
                  </div>
                ))}
              </div>
            </section>
          )}
          <section className={s.panel} aria-labelledby="courses-title">
            <h2 id="courses-title">Courses, fees and admissions</h2>
            {courses.length === 0 ? (
              <p>{c.isPartner
                ? "Courses, fees and online applications for this college are coming to this page soon."
                : "This college hasn't added its courses and fees yet. Details appear here once the college completes its FormPoint profile."}</p>
            ) : (
              <ul className={s.courseList}>
                {courses.map((k) => {
                  const fee = firstYearFee(k);
                  const exams = k.qualifyingExams.map((x) => x.examCode).join(", ");
                  return (
                    <li key={k.id}>
                      <div>
                        <strong>{k.name}{k.applicationOpen && <span className={s.open}>Applications open</span>}</strong>
                        <div className={s.meta}>{[k.degreeName, k.specializationName, duration(k.durationMonths), modeLabel(k.mode), admissionLabel(k.admissionProcess), exams && `via ${exams}`, k.intake ? `${k.intake} seats` : null].filter(Boolean).join(" · ")}</div>
                      </div>
                      <div className={s.courseSide}>
                        {fee && <div className={s.fee}>{rupees(fee.paise)} <span className={s.meta}>1st year · {fee.year}</span></div>}
                        {k.applicationOpen && <RegisterButton courseId={k.id} courseName={k.name} collegeName={c.name} />}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
          {rankings.length > 0 && (
            <section className={s.panel} aria-labelledby="rankings-title">
              <h2 id="rankings-title">Rankings</h2>
              <ul className={s.courseList}>
                {rankings.map((r) => (
                  <li key={r.id}>
                    <div>
                      <strong>{RANKING_BODY_LABEL[r.body] ?? r.body} {r.year}{r.category ? ` · ${r.category}` : ""}</strong>
                      <div className={s.meta}>
                        {r.gradeOrRank ? `Rank/grade: ${r.gradeOrRank}` : null}
                        {r.score != null ? `${r.gradeOrRank ? " · " : ""}Score: ${r.score}` : null}
                        {" · "}<a href={r.sourceUrl} target="_blank" rel="noopener noreferrer nofollow">Source</a>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {placements.length > 0 && (
            <section className={s.panel} aria-labelledby="placements-title">
              <h2 id="placements-title">Placements</h2>
              <ul className={s.courseList}>
                {placements.map((p) => (
                  <li key={p.id}>
                    <div>
                      <strong>{p.academicYear}{p.verified && <span className={s.open}>Verified</span>}</strong>
                      <div className={s.meta}>
                        {p.studentsPlaced != null ? `${p.studentsPlaced} students placed` : null}
                      </div>
                    </div>
                    <div className={s.courseSide}>
                      {p.medianSalaryPaise != null && <div className={s.fee}>{rupees(p.medianSalaryPaise)} <span className={s.meta}>median</span></div>}
                      {p.highestSalaryPaise != null && <div className={s.fee}>{rupees(p.highestSalaryPaise)} <span className={s.meta}>highest</span></div>}
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
        <aside className={s.side}>
          {!c.isPartner && (
            <section className={s.panel} aria-labelledby="claim-title">
              <h2 id="claim-title">Do you work here?</h2>
              <p>Claim this listing to add courses, fees and admission details, and receive applications through FormPoint.</p>
              <ClaimButton id={c.id} />
            </section>
          )}
          <p className={s.note}>Source: AICTE directory. Spotted something wrong? Claim the listing or contact us.</p>
        </aside>
      </div>
    </Container>
  );
}

/** NIRF / NAAC / NBA history, newest first within each agency (at most 12 rows). */
function Rankings({ rows }: { rows: RankingEntry[] }) {
  return (
    <section className={s.panel} aria-labelledby="rankings-title">
      <h2 id="rankings-title">Rankings and accreditation</h2>
      <div className={s.tableWrap}>
        <table className={s.dataTable}>
          <thead><tr><th scope="col">Agency</th><th scope="col">Category</th><th scope="col">Year</th><th scope="col">Rank or grade</th></tr></thead>
          <tbody>
            {rows.slice(0, 12).map((r, i) => (
              <tr key={`${r.agency}-${r.category}-${r.year}-${i}`}>
                <th scope="row">{r.agency}</th><td>{r.category ?? "—"}</td><td>{r.year ?? "—"}</td><td className={s.strong}>{r.result}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

/** Placement record by year (from the college's mandatory disclosures); columns without data are left out. */
function Placements({ rows }: { rows: PlacementRow[] }) {
  const has = (k: keyof PlacementRow) => rows.some((r) => r[k] !== null);
  const pct = (r: PlacementRow) => (r.placed !== null && r.total ? ` (${Math.round((r.placed / r.total) * 100)}%)` : "");
  return (
    <section className={s.panel} aria-labelledby="placements-title">
      <h2 id="placements-title">Placements</h2>
      <div className={s.tableWrap}>
        <table className={s.dataTable}>
          <thead>
            <tr>
              <th scope="col">Year</th>
              {has("programme") && <th scope="col">Programme</th>}
              {has("placed") && <th scope="col">Placed</th>}
              {has("median") && <th scope="col">Median salary</th>}
              {has("highest") && <th scope="col">Highest</th>}
              {has("higherStudies") && <th scope="col">Higher studies</th>}
            </tr>
          </thead>
          <tbody>
            {rows.slice(0, 12).map((r, i) => (
              <tr key={`${r.year}-${r.programme}-${i}`}>
                <th scope="row">{r.year ?? "—"}</th>
                {has("programme") && <td>{r.programme ?? "—"}</td>}
                {has("placed") && <td>{r.placed !== null ? `${r.placed.toLocaleString("en-IN")}${r.total ? ` of ${r.total.toLocaleString("en-IN")}` : ""}${pct(r)}` : "—"}</td>}
                {has("median") && <td className={s.strong}>{r.median !== null ? `${lakh(r.median)} / yr` : "—"}</td>}
                {has("highest") && <td>{r.highest !== null ? `${lakh(r.highest)} / yr` : "—"}</td>}
                {has("higherStudies") && <td>{r.higherStudies?.toLocaleString("en-IN") ?? "—"}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>From the college&apos;s mandatory disclosures to AICTE.</p>
    </section>
  );
}
