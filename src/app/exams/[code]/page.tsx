import type { Metadata } from "next";
import { Fragment } from "react";
import { notFound } from "next/navigation";
import { Breadcrumbs, Container } from "@/components/ui";
import { HelpForm } from "@/components/layout/HelpForm";
import { examName, getExam } from "@/lib/exams";
import { STATUS_LABEL, formatDate, pretty, tierText } from "../format";
import s from "../exams.module.css";

type Props = { params: Promise<{ code: string }> };

export const revalidate = 1800;
export async function generateStaticParams() { return []; }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { code } = await params;
  const d = await getExam(decodeURIComponent(code));
  if (!d) return {};
  const e = d.summary;
  return {
    title: `${examName(e)}: form dates, eligibility and documents`,
    description: `${e.name} by ${e.conductedBy}: application form dates, exam date, eligibility and photo/signature specifications.`,
    alternates: { canonical: `/exams/${encodeURIComponent(e.code)}` },
  };
}

/** eligibilityJson is raw jsonb text: show a flat object as a list, anything else as formatted text. */
function Eligibility({ raw }: { raw: string | null }) {
  if (!raw) return <p>Eligibility details haven&apos;t been published yet.</p>;
  let parsed: unknown = null;
  try { parsed = JSON.parse(raw); } catch { return <pre className={s.raw}>{raw}</pre>; }
  if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
    const entries = Object.entries(parsed as Record<string, unknown>);
    if (entries.length && entries.every(([, v]) => v === null || ["string", "number", "boolean"].includes(typeof v))) {
      return (
        <dl className={s.elig}>
          {entries.map(([k, v]) => (
            <Fragment key={k}><dt>{k.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/_/g, " ")}</dt><dd>{v === true ? "Yes" : v === false ? "No" : String(v ?? "—")}</dd></Fragment>
          ))}
        </dl>
      );
    }
  }
  return <pre className={s.raw}>{JSON.stringify(parsed, null, 2)}</pre>;
}

export default async function ExamPage({ params }: Props) {
  const { code } = await params;
  const detail = await getExam(decodeURIComponent(code));
  if (!detail) notFound();
  const e = detail.summary;
  const tier = tierText(e);
  const dates: [string, string | null][] = [
    ["Form opens", formatDate(e.formOpensAt)],
    ["Form closes", formatDate(e.formClosesAt)],
    ["Exam starts", formatDate(e.examStartDate)],
  ];

  return (
    <Container>
      <Breadcrumbs items={[{ name: "Home", href: "/" }, { name: "Exams", href: "/exams" }, { name: examName(e) }]} />
      <section className={s.hero}>
        <div>
          <h1>{e.name}</h1>
          <div className={s.heroMeta}>
            <span>{e.conductedBy}</span>
            {e.cycleStatus && <span className={s.status} data-s={e.cycleStatus}>{STATUS_LABEL[e.cycleStatus]}</span>}
            {tier && <span className={s.tier}>{tier}</span>}
          </div>
        </div>
        <div className={s.links}>
          {e.formLink && e.cycleStatus === "OPEN" && <a href={e.formLink} target="_blank" rel="noopener noreferrer" className={`${s.btn} ${s.btnPrimary}`}>Fill the form</a>}
          {e.officialUrl && <a href={e.officialUrl} target="_blank" rel="noopener noreferrer" className={s.btn}>Official website</a>}
        </div>
      </section>

      <div className={s.layout}>
        <div className={s.main}>
          <section className={s.panel} aria-labelledby="docs-title">
            <h2 id="docs-title">Documents you&apos;ll need</h2>
            {detail.documents.length === 0 ? <p>Document requirements haven&apos;t been published yet.</p> : (
              <>
                <p>Upload these once in your FormPoint profile; we resize them to each exam&apos;s rules.</p>
                <div className={s.tableWrap}>
                  <table className={s.table}>
                    <thead><tr><th scope="col">Document</th><th scope="col">Format</th><th scope="col">File size</th><th scope="col">Dimensions</th><th scope="col">Notes</th></tr></thead>
                    <tbody>
                      {detail.documents.map((d, i) => (
                        <tr key={`${d.docType}-${i}`}>
                          <td>{pretty(d.docType)}</td>
                          <td>{d.format}</td>
                          <td>{d.minKb || d.maxKb ? `${d.minKb}–${d.maxKb} KB` : "—"}</td>
                          <td>{d.widthPx && d.heightPx ? `${d.widthPx} × ${d.heightPx} px` : "—"}</td>
                          <td>{d.notes || "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </section>
          <section className={s.panel} aria-labelledby="elig-title">
            <h2 id="elig-title">Eligibility</h2>
            <Eligibility raw={detail.eligibilityJson} />
          </section>
        </div>
        <aside className={s.side}>
          <section className={s.panel} aria-labelledby="dates-title">
            <h2 id="dates-title">Key dates</h2>
            <dl className={s.dates}>
              {dates.map(([k, v]) => <Fragment key={k}><dt>{k}</dt><dd>{v ?? "To be announced"}</dd></Fragment>)}
            </dl>
          </section>
          <section className={s.panel}>
            <h2>About</h2>
            <dl className={s.dates}>
              {e.stream && <><dt>Stream</dt><dd>{pretty(e.stream)}</dd></>}
              {e.level && <><dt>Level</dt><dd>{pretty(e.level)}</dd></>}
              {e.examType && <><dt>Type</dt><dd>{pretty(e.examType)}</dd></>}
            </dl>
          </section>
          <HelpForm context={`exam:${e.code}`} title={`Need help with ${examName(e)}?`} />
        </aside>
      </div>
    </Container>
  );
}
