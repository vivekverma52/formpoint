/**
 * Building blocks for the college detail page -- real data only (see `lib/college-detail.ts`).
 * Every section renders an honest "not yet available" state instead of crashing or fabricating
 * a number when an institution has nothing published for that section yet.
 */
import type { ReactNode } from "react";
import { Badge, Button, IconTile, Icon, type IconName } from "@/components/ui";
import { ApplyButton } from "@/components/shortlist/Apply";
import { count, rupees } from "@/lib/format";
import type { RealCollege } from "@/lib/college-detail";
import type { Tone } from "@/lib/types";
import s from "./CollegeSections.module.css";

/** Titled card section used for every block on the detail page. */
export function DetailSection({ id, title, icon, tone = "blue", action, children }: { id: string; title: string; icon: IconName; tone?: Tone; action?: ReactNode; children: ReactNode }) {
  return (
    <section id={id} className={s.section} aria-labelledby={`${id}-h`}>
      <h2 id={`${id}-h`} className={s.sectionTitle}>
        <IconTile tone={tone}><Icon name={icon} /></IconTile>
        {title}
        {action && <span className={s.sectionAction}>{action}</span>}
      </h2>
      {children}
    </section>
  );
}

export function CourseFees({ college: c }: { college: RealCollege }) {
  if (c.courses.length === 0) return <p className="mute">Courses aren&apos;t listed for this institution yet.</p>;
  return (
    <div className={s.fees}>
      {c.courses.map((p) => {
        const tuition: (typeof p.feeByYear)[number] | undefined = p.feeByYear.find((f) => f.component?.toUpperCase() === "TUITION") ?? p.feeByYear[0];
        return (
          <div key={p.id} className={s.fee}>
            <div className={s.feeHead}>
              <b>{p.name}</b>
              {p.applicationOpen && <ApplyButton size="sm" iconRight="external" targets={[{ slug: c.slug, name: c.name }]}>Apply</ApplyButton>}
            </div>
            <dl className={s.feeGrid}>
              <div><dt>Yearly fee</dt><dd>{tuition ? rupees(tuition.amountPaise) : "Not reported yet"}</dd></div>
              <div><dt>Duration</dt><dd>{p.durationMonths ? `${Math.round(p.durationMonths / 12)} yr` : "—"}</dd></div>
              <div><dt>Intake</dt><dd>{p.intake ?? "—"}</dd></div>
              <div><dt>Mode</dt><dd>{p.mode ?? "—"}</dd></div>
            </dl>
            {p.qualifyingExams.length > 0 && (
              <p className={s.examNote}>Qualifying exam{p.qualifyingExams.length > 1 ? "s" : ""}: {p.qualifyingExams.map((e) => e.examCode).join(", ")}</p>
            )}
          </div>
        );
      })}
    </div>
  );
}

export function CutoffTable({ college: c }: { college: RealCollege }) {
  const examCodes = Array.from(new Set(c.courses.flatMap((p) => p.qualifyingExams.map((e) => e.examCode))));
  if (examCodes.length === 0) {
    return <p className="mute">{c.name} hasn&apos;t published category-wise closing ranks yet.</p>;
  }
  return (
    <>
      <p className="mute">Admission is through: {examCodes.join(", ")}.</p>
      <Button size="sm" variant="primary" iconRight="arrowRight" href={`/predictor?exam=${encodeURIComponent(examCodes[0] ?? "")}`} className={s.mt}>Check your chances</Button>
    </>
  );
}

export function PlacementChart({ college: c }: { college: RealCollege }) {
  const years = c.placements.filter((p) => p.medianSalaryPaise != null || p.highestSalaryPaise != null);
  if (years.length === 0) {
    return <p className="mute">No year-by-year placement figures reported for this institution yet.</p>;
  }
  return (
    <>
      <div className={s.tableWrap}>
        <table className={s.table}>
          <caption className="sr-only">Placements by year</caption>
          <thead><tr><th scope="col">Year</th><th scope="col">Placed</th><th scope="col">Median</th><th scope="col">Highest</th></tr></thead>
          <tbody>
            {years.map((y) => (
              <tr key={y.id}>
                <td>{y.academicYear}</td>
                <td className="num">{y.placedPct != null ? `${y.placedPct}%` : y.studentsPlaced != null ? y.studentsPlaced : "—"}</td>
                <td className="num">{y.medianSalaryPaise != null ? rupees(y.medianSalaryPaise) : "—"}</td>
                <td className="num">{y.highestSalaryPaise != null ? rupees(y.highestSalaryPaise) : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {c.recruiters.length > 0 && (
        <>
          <div className="eyebrow" style={{ marginTop: 16 }}>Recruiters</div>
          <ul className={s.recruiters}>{c.recruiters.map((r) => <li key={r}>{r}</li>)}</ul>
        </>
      )}
    </>
  );
}

export function RatingBreakdown({ college: c }: { college: RealCollege }) {
  if (c.averageRating == null) {
    return <p className="mute">No student reviews yet -- be the first to review after applying through FormPoint.</p>;
  }
  return (
    <div className={s.ratingGrid}>
      <b className={s.big}>{c.averageRating.toFixed(1)}</b>
      <div className="num mute" style={{ fontSize: 12, marginTop: 4 }}>{count(c.reviewCount)} verified ratings</div>
    </div>
  );
}

export function AdmissionSteps({ college: c }: { college: RealCollege }) {
  if (c.admissionSteps.length === 0) return <p className="mute">Admission steps haven&apos;t been published for this institution yet.</p>;
  return (
    <ol className={s.steps}>
      {c.admissionSteps.map((step) => (
        <li key={step.id}>
          <b>{step.title}</b>
          {step.description && <p>{step.description}</p>}
          {step.documentRequired && <p className="mute">Documents: {step.documentRequired}</p>}
          {step.deadlineNote && <p className="mute">{step.deadlineNote}</p>}
        </li>
      ))}
    </ol>
  );
}

export function FacultyList({ college: c }: { college: RealCollege }) {
  if (c.faculty.length === 0) return <p className="mute">No faculty directory published yet.</p>;
  return (
    <ul className={s.faculty}>
      {c.faculty.map((f) => (
        <li key={f.id}>
          <b>{f.name}</b>
          <span className="mute">{[f.designation, f.department].filter(Boolean).join(", ")}</span>
          {f.qualification && <span className="mute">{f.qualification}</span>}
        </li>
      ))}
    </ul>
  );
}

export function AlumniList({ college: c }: { college: RealCollege }) {
  if (c.alumni.length === 0) return <p className="mute">No notable alumni listed yet.</p>;
  return (
    <ul className={s.alumni}>
      {c.alumni.map((a) => (
        <li key={a.id}>
          {a.isFeatured && <Badge tone="amber">Featured</Badge>}
          <b>{a.name}</b>
          {a.batchYear && <span className="mute"> · Batch of {a.batchYear}</span>}
          {a.currentPosition && <p>{a.currentPosition}</p>}
        </li>
      ))}
    </ul>
  );
}

export function HostelList({ college: c }: { college: RealCollege }) {
  if (c.hostels.length === 0) return <p className="mute">No hostel details published yet.</p>;
  return (
    <ul className={s.hostels}>
      {c.hostels.map((h) => (
        <li key={h.id}>
          <b>{h.name}</b> <span className="mute">({h.type.replace(/_/g, "-").toLowerCase()})</span>
          <p className="mute">
            {[h.capacity ? `${h.capacity} seats` : null, h.feePerYearPaise != null ? `${rupees(h.feePerYearPaise)}/yr` : null, h.distanceFromCampusText].filter(Boolean).join(" · ")}
          </p>
          {h.amenities.length > 0 && <p className="mute">{h.amenities.join(", ")}</p>}
        </li>
      ))}
    </ul>
  );
}

/**
 * Real institution-level data from official NIRF filings: faculty counts and capital/operational
 * expenditure. Some institutions file multiple separate NIRF submissions (one per department/
 * campus) with genuinely different numbers each -- shown per filing (by `irCode`), never summed
 * into one misleading total.
 */
export function InstitutionDataReport({ college: c }: { college: RealCollege }) {
  if (c.facultyReports.length === 0 && c.financials.length === 0) {
    return <p className="mute">No official filing data published for this institution yet.</p>;
  }
  const financialsByFiling = new Map<string, typeof c.financials>();
  for (const f of c.financials) {
    const list = financialsByFiling.get(f.irCode) ?? [];
    list.push(f);
    financialsByFiling.set(f.irCode, list);
  }
  return (
    <div className={s.filings}>
      {c.facultyReports.length > 0 && (
        <div className={s.fee}>
          <div className={s.feeHead}><b>Faculty strength</b></div>
          <dl className={s.feeGrid}>
            {c.facultyReports.map((f) => (
              <div key={f.irCode}>
                <dt>Filing {f.irCode}{f.reportYear ? ` (${f.reportYear})` : ""}</dt>
                <dd>{f.facultyCount != null ? `${count(f.facultyCount)} faculty` : "—"}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}
      {[...financialsByFiling.entries()].map(([irCode, rows]) => (
        <div key={irCode} className={s.fee}>
          <div className={s.feeHead}><b>Expenditure — filing {irCode}</b></div>
          <div className={s.tableWrap}>
            <table className={s.table}>
              <caption className="sr-only">Capital and operational expenditure by year, filing {irCode}</caption>
              <thead><tr><th scope="col">Year</th><th scope="col">Capital expenditure</th><th scope="col">Operational expenditure</th></tr></thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={`${r.irCode}-${r.financialYear}`}>
                    <td>{r.financialYear}</td>
                    <td className="num">{r.capitalExpenditurePaise != null ? rupees(r.capitalExpenditurePaise) : "—"}</td>
                    <td className="num">{r.operationalExpenditurePaise != null ? rupees(r.operationalExpenditurePaise) : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ))}
      <p className="mute" style={{ marginTop: 8 }}>Source: official NIRF data submitted by the institution.</p>
    </div>
  );
}

export function Faq({ items }: { items: { q: string; a: string }[] }) {
  return (
    <div>
      {items.map((it) => (
        <details key={it.q} className={s.faq}>
          <summary>{it.q}</summary>
          <p>{it.a}</p>
        </details>
      ))}
    </div>
  );
}

export function SideBox({ title, icon, children }: { title: string; icon?: IconName; children: ReactNode }) {
  return (
    <section className={s.side}>
      <h3>{icon && <Icon name={icon} />}{title}</h3>
      {children}
    </section>
  );
}

export function CampusMap({ college: c }: { college: RealCollege }) {
  const place = [c.districtName, c.stateName].filter(Boolean).join(", ");
  const q = encodeURIComponent(`${c.name}, ${place}`);
  return (
    <SideBox title="Location" icon="pin">
      <div className={s.mapFoot}>
        <span className="mute">{place || "Location on file"}</span>
        <div className={s.mapBtns}>
          <Button size="sm" href={`https://www.google.com/maps/search/?api=1&query=${q}`}>View map</Button>
          <Button size="sm" variant="primary" href={`https://www.google.com/maps/dir/?api=1&destination=${q}`}>Directions</Button>
        </div>
      </div>
    </SideBox>
  );
}
