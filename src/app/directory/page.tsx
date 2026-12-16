import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs, Container, EmptyState, Icon, PageHeader } from "@/components/ui";
import {
  ADMISSION_PROCESSES, DIRECTORY_PAGE_SIZE, FEE_CEILINGS, INSTITUTION_TYPES, STUDY_MODES, directoryCollegeHref, directoryHref,
  getDistricts, getStates, getStreams, hasAdvanced, isVerified, ownershipLabel, parseDirectoryQuery, searchDirectory, typeLabel,
} from "@/lib/directory";
import { examName, getExams } from "@/lib/exams";
import { getRef } from "@/lib/profile";
import { lakh, rupees } from "@/lib/format";
import s from "./directory.module.css";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const q = parseDirectoryQuery(await searchParams);
  const filtered = Boolean(q.q || q.stateCode || q.institutionType || hasAdvanced(q) || q.page > 1);
  return {
    title: "College directory — all AICTE-listed colleges in India",
    description: "Search every AICTE-listed college and university in India by name, state and type.",
    alternates: { canonical: "/directory" },
    // Filtered/paged views are endless near-duplicates: keep only the main page in search results.
    robots: filtered ? { index: false, follow: true } : undefined,
  };
}

export default async function DirectoryPage({ searchParams }: Props) {
  const q = parseDirectoryQuery(await searchParams);
  const [result, states, exams, categories, streams, districts] = await Promise.all([
    searchDirectory(q), getStates(), getExams(), getRef("categories"), getStreams(), getDistricts(),
  ]);
  const filtered = Boolean(q.q || q.stateCode || q.institutionType || hasAdvanced(q));
  const examOpts = (exams ?? []).map((e) => ({ value: e.code, label: examName(e) })).sort((a, b) => a.label.localeCompare(b.label));
  const stateName = states.find((x) => x.code === q.stateCode)?.name;

  return (
    <Container>
      <Breadcrumbs items={[{ name: "Home", href: "/" }, { name: "College directory" }]} />
      <PageHeader eyebrow="88,000+ institutions" title="College directory" description="Every AICTE-listed college and university in India. Search by name, then narrow by state and type." />

      {/* A plain GET form: works without JavaScript, and every result page has a shareable URL. */}
      <form action="/directory" method="get" className={s.filters} role="search">
        <label className={s.search}>
          <span className="sr-only">College name</span>
          <Icon name="search" size={18} />
          <input type="search" name="q" defaultValue={q.q} placeholder="Search by college name, e.g. “Government Engineering College”" autoComplete="off" />
        </label>
        {states.length > 0 && (
          <label className={s.select}>
            <span className="sr-only">State</span>
            <select name="state" defaultValue={q.stateCode ?? ""}>
              <option value="">All states</option>
              {states.map((st) => <option key={st.code} value={st.code}>{st.name}</option>)}
            </select>
          </label>
        )}
        <label className={s.select}>
          <span className="sr-only">Institution type</span>
          <select name="type" defaultValue={q.institutionType ?? ""}>
            <option value="">All types</option>
            {INSTITUTION_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
          </select>
        </label>
        <button type="submit" className={s.go}>Search</button>
        {filtered && <Link href="/directory" className={s.clear}>Clear</Link>}
        {/* Course-level filters (planned /colleges/search): open by default when one is in use. */}
        <details className={s.more} open={hasAdvanced(q) || undefined}>
          <summary>More filters</summary>
          <div className={s.moreGrid}>
            {streams.length > 0 && (
              <label className={s.select}><span>Stream</span>
                <select name="stream" defaultValue={q.stream ?? ""}><option value="">Any</option>{streams.map((st) => <option key={st.code} value={st.code}>{st.name}</option>)}</select>
              </label>
            )}
            {districts.length > 0 && (
              <label className={s.select}><span>District</span>
                <select name="districtId" defaultValue={q.districtId ?? ""}>
                  <option value="">Any</option>
                  {districts.map((d) => <option key={d.id} value={d.id}>{d.name} ({d.collegeCount})</option>)}
                </select>
              </label>
            )}
            <label className={s.select}><span>Study mode</span>
              <select name="mode" defaultValue={q.mode ?? ""}><option value="">Any</option>{STUDY_MODES.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}</select>
            </label>
            <label className={s.select}><span>Admission</span>
              <select name="admission" defaultValue={q.admissionProcess ?? ""}><option value="">Any</option>{ADMISSION_PROCESSES.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}</select>
            </label>
            {examOpts.length > 0 && (
              <label className={s.select}><span>Entrance exam</span>
                <select name="exam" defaultValue={q.examCode ?? ""}><option value="">Any</option>{examOpts.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}</select>
              </label>
            )}
            <label className={s.select}><span>Max yearly fee</span>
              <select name="maxFee" defaultValue={q.maxFee ? String(q.maxFee) : ""}><option value="">Any</option>{FEE_CEILINGS.map((v) => <option key={v} value={v}>Up to {lakh(v)}</option>)}</select>
            </label>
            {categories.length > 0 && (
              <label className={s.select}><span>Fee category</span>
                <select name="category" defaultValue={q.category ?? ""}><option value="">Any</option>{categories.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}</select>
              </label>
            )}
          </div>
        </details>
      </form>
      {result.ok && result.advanced === "unavailable" && (
        <p className={s.heads} role="status">Course, fee and exam filters aren&apos;t available yet. Colleges are still adding their courses. Showing results for your name, state and type filters only.</p>
      )}

      {!result.ok ? (
        <EmptyState title="The directory is temporarily unavailable." description="Please try again in a few minutes." />
      ) : result.items.length === 0 ? (
        <EmptyState
          title="No colleges match your search."
          description={filtered ? "Check the spelling, or remove a filter." : "Nothing to show yet."}
          action={filtered ? <Link href="/directory" className={s.clear}>Clear filters</Link> : undefined}
        />
      ) : (
        <>
          <p className={s.summary} aria-live="polite">
            {filtered ? "Showing" : "Browse"} colleges{q.q ? <> matching <strong>“{q.q}”</strong></> : null}
            {stateName ? <> in <strong>{stateName}</strong></> : null}
            {q.page > 1 ? <> · page {q.page}</> : null}
          </p>
          <ul className={s.grid}>
            {result.items.map((c) => (
              <li key={c.id}>
                <Link href={directoryCollegeHref(c)} className={s.card}>
                  <span className={s.mono} aria-hidden>{(c.shortName || c.name).slice(0, 4).toUpperCase()}</span>
                  <span className={s.body}>
                    <strong className={s.name}>{c.name}</strong>
                    <span className={s.place}>{[c.districtName, c.stateName].filter(Boolean).join(", ")}</span>
                    {c.matchingCourses && c.matchingCourses.length > 0 && (
                      <span className={s.courses}>
                        {c.matchingCourses.slice(0, 3).map((m) => (
                          <span key={m.courseId}>{m.name}{m.feeFromPaise ? ` · from ${rupees(m.feeFromPaise)}/yr` : ""}</span>
                        ))}
                        {c.matchingCourses.length > 3 && <span>+{c.matchingCourses.length - 3} more matching courses</span>}
                      </span>
                    )}
                    <span className={s.tags}>
                      {c.institutionType && <span className={s.tag}>{typeLabel(c.institutionType)}</span>}
                      {c.ownership && <span className={s.tag}>{ownershipLabel(c.ownership)}</span>}
                      {isVerified(c.verificationStatus) && <span className={`${s.tag} ${s.verified}`}>Verified</span>}
                      {c.isPartner && <span className={`${s.tag} ${s.partner}`}>FormPoint partner</span>}
                    </span>
                  </span>
                  <Icon name="chevronRight" size={18} />
                </Link>
              </li>
            ))}
          </ul>
          {(q.page > 1 || result.hasNext) && (
            <nav className={s.pager} aria-label="Pages">
              {q.page > 1 ? <Link href={directoryHref({ ...q, page: q.page - 1 })} rel="prev">← Previous</Link> : <span />}
              <span className={s.pageNo}>Page {q.page}</span>
              {result.hasNext ? <Link href={directoryHref({ ...q, page: q.page + 1 })} rel="next">Next →</Link> : <span />}
            </nav>
          )}
          <p className={s.note}>Source: AICTE directory · {DIRECTORY_PAGE_SIZE} per page. Fees, courses and rankings will appear as colleges complete their profiles.</p>
        </>
      )}
    </Container>
  );
}
