"use client";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState, type FormEvent } from "react";
import { Button, EmptyState, Icon, type IconName } from "@/components/ui";
import { Monogram } from "@/components/college/Monogram";
import { SaveButton } from "@/components/shortlist/ShortlistControls";
import { ApplyButton } from "@/components/shortlist/Apply";
import { count, cutoffLabel } from "@/lib/format";
import { CATEGORIES, CATEGORY_RELAX, categoryRank, chanceFor, closingFor, marginText, RANK_EXAMS, rankEstimate, type RankExam } from "@/lib/predictor";
import type { Category, Chance, CutoffUnit, Exam, ExamKey, Ownership, Stream } from "@/lib/types";
import type { PredictorConfigBundle } from "@/lib/backend/types";
import { MarksCurve } from "./MarksCurve";
import { ToolHero } from "./ToolHero";
import s from "./Predictor.module.css";

type RelaxTable = Record<Category, [number, number]>;
/** A rank-predictor exam, plus whether its curve came from the CMS (only JEE Main's can, today). */
type RankModel = RankExam & { real: boolean };

export interface PredictorCollege {
  slug: string; name: string; fullName: string; short: string;
  city: string; state: string; ownership: Ownership; stream: Stream; logo?: string;
  nirf: number; averageLpa: number | null; feeFrom: number | null;
  cutoff: { exam: ExamKey; close: number; unit: CutoffUnit };
}

const DEFAULTS: Partial<Record<ExamKey, string>> = { "JEE Main": "5200", "JEE Advanced": "420", "NEET UG": "300", CAT: "98.8", CLAT: "150", "CUET UG": "99.5", BITSAT: "320", VITEEE: "8000" };
const ORDER: Record<Chance, number> = { safe: 0, likely: 1, reach: 2 };
const CHANCES: Chance[] = ["safe", "likely", "reach"];
/** Status always carries an icon and a word, never colour alone. */
const CHANCE: Record<Chance, { label: string; icon: IconName; note: string; hint: string }> = {
  safe: { label: "Safe", icon: "check", note: "Strong chance", hint: "comfortably better than last year's cutoff" },
  likely: { label: "Likely", icon: "target", note: "Close call", hint: "close to the cutoff, either side" },
  reach: { label: "Reach", icon: "trophy", note: "Long shot", hint: "beyond the cutoff; possible if cutoffs move" },
};
type Mode = "college" | "rank";
const MODES: { value: Mode; icon: IconName; label: string; from: string; to: string }[] = [
  { value: "college", icon: "target", label: "College predictor", from: "Rank", to: "colleges" },
  { value: "rank", icon: "calculator", label: "Rank predictor", from: "Marks", to: "rank" },
];
const UNIT: Record<CutoffUnit, { label: string; suffix: string; hint: string }> = {
  rank: { label: "Category rank", suffix: "rank", hint: "Use your category rank. Lower is better." },
  pct: { label: "Percentile", suffix: "%ile", hint: "Between 0 and 100. Higher is better." },
  score: { label: "Score", suffix: "marks", hint: "Your exam score. Higher is better." },
};

/** Null when the value is usable, else what's wrong (empty input is not an error, just a prompt). */
function problemWith(raw: string, unit: CutoffUnit): string | null {
  if (!raw.trim()) return null;
  const v = Number(raw);
  if (!Number.isFinite(v)) return "Enter a number.";
  if (unit === "rank" && (v < 1 || !Number.isInteger(v))) return "Ranks are whole numbers, starting at 1.";
  if (unit === "pct" && (v < 0 || v > 100)) return "Percentile is between 0 and 100.";
  if (unit === "score" && v < 0) return "A score can't be negative.";
  return null;
}

/** College + rank predictor. Mode, exam and the submitted category and rank live in the URL, so results are linkable. */
export function Predictor({ exams, colleges, predictorConfig }: { exams: Exam[]; colleges: PredictorCollege[]; predictorConfig?: PredictorConfigBundle | null }) {
  // Category relaxations and the JEE Main curve from the CMS (superadmin → Predictor), falling back to the sample values.
  const relaxTable = useMemo<RelaxTable>(() => {
    const t: RelaxTable = { ...CATEGORY_RELAX };
    for (const row of predictorConfig?.categoryRelax ?? []) {
      if (row.category in t) t[row.category as Category] = [Number(row.rankMult), Number(row.relax)];
    }
    return t;
  }, [predictorConfig]);
  const rankExams = useMemo<RankModel[]>(() => {
    const rows = predictorConfig?.jeeCurve ?? [];
    return RANK_EXAMS.map((e) => (e.key !== "JEE Main" ? { ...e, real: false } : {
      ...e,
      curve: rows.length > 1 ? [...rows].sort((a, b) => b.marks - a.marks).map((p) => [p.marks, Number(p.percentile)] as [number, number]) : e.curve,
      candidates: predictorConfig?.jeeCandidates || e.candidates,
      real: rows.length > 1,
    }));
  }, [predictorConfig]);
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const mode: Mode = params.get("mode") === "rank" ? "rank" : "college";
  const available = exams.filter((e) => colleges.some((c) => c.cutoff.exam === e.key));
  const exam = available.find((e) => e.key === params.get("exam")) ?? available.find((e) => e.key === "JEE Advanced") ?? available[0];

  // What was last submitted (?cat=&v= for colleges, ?cat=&marks= for rank). Nothing yet means no results are shown.
  const catParam = params.get("cat");
  const category: Category = (CATEGORIES as string[]).includes(catParam ?? "") ? (catParam as Category) : "General";
  const submitted = params.get("v") ? { category, value: params.get("v")! } : null;
  const rankExam = rankExams.find((e) => e.key === params.get("exam")) ?? rankExams[0]!;
  const rankSubmitted = params.get("marks") ? { category, marks: params.get("marks")! } : null;

  const setParam = (patch: Record<string, string | null>) => {
    const sp = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(patch)) v === null ? sp.delete(k) : sp.set(k, v);
    router.replace(`${pathname}?${sp.toString()}`, { scroll: false });
  };

  return (
    <div className={s.page}>
      <ToolHero
        className={s.hero}
        title={mode === "rank" ? <>Turn your marks into a <em>rank</em></> : <>Find colleges that match your <em>rank</em></>}
        right={<ModeSwitch mode={mode} onChange={(m) => setParam({ mode: m === "rank" ? "rank" : null })} />}
      />

      {mode === "rank" ? (
        <RankMode
          exams={rankExams} exam={rankExam} submitted={rankSubmitted}
          canFind={(k) => available.some((e) => e.key === k)}
          onSubmit={(key, cat, marks) => setParam({ exam: key, cat, marks })}
          onFind={(key, cat, value) => setParam({ mode: null, exam: key, cat, v: value })}
        />
      ) : exam ? (
        <CollegeMode
          exams={available} exam={exam} colleges={colleges} relaxTable={relaxTable} submitted={submitted}
          onSubmit={(key, cat, v) => setParam({ exam: key, cat, v })}
        />
      ) : (
        <EmptyState title="No exams with cutoff data yet." />
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ college mode */

function CollegeMode({ exams, exam, colleges, relaxTable, submitted, onSubmit }: {
  exams: Exam[]; exam: Exam; colleges: PredictorCollege[]; relaxTable: RelaxTable;
  submitted: { category: Category; value: string } | null; onSubmit: (exam: ExamKey, category: Category, value: string) => void;
}) {
  // The form edits a draft; the list only changes when it's submitted.
  const [draftExam, setDraftExam] = useState<ExamKey>(exam.key);
  const [draftCat, setDraftCat] = useState<Category>(submitted?.category ?? "General");
  const [draftValue, setDraftValue] = useState(submitted?.value ?? "");
  const [tried, setTried] = useState(false);
  // Back/forward (or Rank predictor's "Find colleges") changes the URL: bring the form in line with it.
  useEffect(() => {
    setDraftExam(exam.key);
    if (submitted) { setDraftCat(submitted.category); setDraftValue(submitted.value); }
  }, [exam.key, submitted?.category, submitted?.value]);

  const examId = useId(), catId = useId(), inputId = useId(), hintId = useId(), headId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const resultsRef = useRef<HTMLElement>(null);
  const scrollOnResult = useRef(false);

  const perExam = (k: ExamKey) => colleges.filter((c) => c.cutoff.exam === k).length;
  const draftUnit = exams.find((e) => e.key === draftExam)?.unit ?? exam.unit;
  const problem = problemWith(draftValue, draftUnit) ?? (tried && !draftValue.trim() ? `Enter your ${UNIT[draftUnit].label.toLowerCase()}.` : null);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (!draftValue.trim() || problemWith(draftValue, draftUnit)) { inputRef.current?.focus(); return; }
    scrollOnResult.current = true;
    onSubmit(draftExam, draftCat, draftValue.trim());
  };

  // Results: from what was submitted (the URL), not from the draft.
  const unit = exam.unit;
  const category = submitted?.category ?? "General";
  const v = submitted && !problemWith(submitted.value, unit) ? Number(submitted.value) : null;
  const pool = useMemo(() => colleges.filter((c) => c.cutoff.exam === exam.key), [colleges, exam.key]);
  const results = useMemo(() => {
    if (v === null) return [];
    return pool
      .map((c) => {
        const closing = closingFor(c.cutoff.close, c.cutoff.unit, category, relaxTable);
        return { c, closing, chance: chanceFor(v, closing, c.cutoff.unit) };
      })
      .sort((a, b) => ORDER[a.chance] - ORDER[b.chance] || a.c.nirf - b.c.nirf); // best chance first, then NIRF
  }, [pool, v, category, relaxTable]);

  const yours = unit === "rank" ? `rank ${count(v ?? 0)}` : cutoffLabel(v ?? 0, unit);

  // After a submit, bring the list into view if it starts low on the screen (phones, where the form stacks).
  const resultKey = `${exam.key}|${category}|${v}`;
  useEffect(() => {
    if (!scrollOnResult.current) return;
    scrollOnResult.current = false;
    const el = resultsRef.current;
    if (el && el.getBoundingClientRect().top > window.innerHeight * 0.6) el.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [resultKey]);

  return (
    <div className={s.finderWrap}>
      <form className={s.finder} onSubmit={submit} noValidate aria-label="Find colleges for your rank">
        <div className={s.fGroup}>
          <label htmlFor={examId} className={s.fLabel}>Exam</label>
          <div className={s.selectWrap}>
            <select id={examId} value={draftExam} onChange={(e) => { setDraftExam(e.target.value as ExamKey); setDraftValue(""); setTried(false); }}>
              {exams.map((e) => <option key={e.key} value={e.key}>{e.key} · {perExam(e.key)} {perExam(e.key) === 1 ? "college" : "colleges"}</option>)}
            </select>
            <Icon name="chevronDown" size={16} />
          </div>
        </div>
        <div className={s.fGroup}>
          <label htmlFor={catId} className={s.fLabel}>Category</label>
          <div className={s.selectWrap}>
            <select id={catId} value={draftCat} onChange={(e) => setDraftCat(e.target.value as Category)}>
              {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <Icon name="chevronDown" size={16} />
          </div>
        </div>
        <div className={s.fGroup}>
          <label htmlFor={inputId} className={s.fLabel}>Your {UNIT[draftUnit].label.toLowerCase()}</label>
          <div className={s.fInput} data-invalid={problem ? "" : undefined}>
            {draftUnit === "rank" && <span className={s.affix}>#</span>}
            <input ref={inputRef} id={inputId} type="number" inputMode="decimal" min={draftUnit === "rank" ? 1 : 0} max={draftUnit === "pct" ? 100 : undefined}
              step={draftUnit === "pct" ? "0.1" : "1"} value={draftValue} onChange={(e) => setDraftValue(e.target.value)}
              placeholder={`e.g. ${DEFAULTS[draftExam] ?? ""}`} aria-describedby={hintId} aria-invalid={problem ? true : undefined} />
            <span className={s.affix}>{UNIT[draftUnit].suffix}</span>
          </div>
        </div>
        <Button type="submit" variant="primary" iconRight="arrowRight" className={s.submit}>Find colleges</Button>
        <p id={hintId} className={problem ? s.fError : "sr-only"} role={problem ? "alert" : undefined}>{problem ?? UNIT[draftUnit].hint}</p>
      </form>

      <section ref={resultsRef} className={s.results} aria-labelledby={headId}>
        {v === null ? (
          <div className={s.prompt}>
            <span className={s.promptIcon}><Icon name="target" size={24} /></span>
            <h2 id={headId}>Your college list will appear here</h2>
            <p>Choose your exam and category, enter your {UNIT[draftUnit].label.toLowerCase()}, then press <b>Find colleges</b>. We&apos;ll sort every matching college into three groups:</p>
            <ul className={s.legendRow}>
              {CHANCES.map((k) => <li key={k}><ChanceTag chance={k} /><span>{CHANCE[k].note}</span></li>)}
            </ul>
          </div>
        ) : (
          <>
            {/* Just the list, in one card. The heading is for screen readers; the form above already says what was searched. */}
            <h2 id={headId} className="sr-only">{results.length} {results.length === 1 ? "college" : "colleges"} for {exam.key}, {category}, {yours}</h2>
            <p className="sr-only" aria-live="polite">{results.length} {results.length === 1 ? "college" : "colleges"} found.</p>
            <ul className={s.rows}>
              {results.map(({ c, closing, chance }) => <ResultRow key={c.slug} c={c} closing={closing} chance={chance} value={v} />)}
            </ul>
            <details className={s.howInline}>
              <summary><Icon name="info" size={15} />How we predict</summary>
              <div className={s.howPop}>
                <ul>{CHANCES.map((k) => <li key={k}><ChanceTag chance={k} /> {CHANCE[k].hint}.</li>)}</ul>
                <p>We compare your value with last year&apos;s closing value at each college, adjusted for your category. Cutoffs move every year, so treat this as a guide. Sample data.</p>
              </div>
            </details>
          </>
        )}
      </section>
    </div>
  );
}

/** One slim list row: the college, last year's cutoff, your chance in a word and a phrase, then Save and Apply. */
function ResultRow({ c, closing, chance, value }: { c: PredictorCollege; closing: number; chance: Chance; value: number }) {
  return (
    <li className={s.row} data-chance={chance}>
      <Monogram text={c.short} size="sm" logo={c.logo} stream={c.stream} />
      <div className={s.rowName}>
        <Link href={`/college/${c.slug}`} className={s.name}>{c.name}</Link>
        <span className={s.rowSub}>
          <span className={s.subCity}>{c.city}</span>
          <span className={s.subNirf}>NIRF #{c.nirf}</span>
          <span className={s.subCut}>Cutoff <b>{cutoffLabel(closing, c.cutoff.unit)}</b></span>
        </span>
      </div>
      <div className={s.rowCut}><span className={s.cutLabel}>Cutoff </span><b>{cutoffLabel(closing, c.cutoff.unit)}</b></div>
      <div className={s.rowChance}>
        <ChanceTag chance={chance} />
        <span className={s.rowMargin}>{marginText(value, closing, c.cutoff.unit)}</span>
      </div>
      <div className={s.rowActions}>
        <SaveButton slug={c.slug} name={c.name} />
        <ApplyButton targets={[{ slug: c.slug, name: c.name }]} size="sm" iconRight="arrowRight" className={s.apply}>Apply</ApplyButton>
      </div>
    </li>
  );
}

function ChanceTag({ chance }: { chance: Chance }) {
  const k = CHANCE[chance];
  return <span className={s.tag} data-tone={chance}><Icon name={k.icon} size={13} />{k.label}</span>;
}

/** Top of the details panel: a title and a reminder that nothing needs submitting. */
/** College / Rank predictor switch: two labelled cards (real radios) that say what each tool turns into what. */
function ModeSwitch({ mode, onChange }: { mode: Mode; onChange: (m: Mode) => void }) {
  const group = useId();
  return (
    <div role="radiogroup" aria-label="Predictor type" className={s.modes}>
      {MODES.map((m) => (
        <label key={m.value} className={s.mode}>
          <input type="radio" name={`mode-${group}`} value={m.value} checked={mode === m.value} onChange={() => onChange(m.value)} />
          <span className={s.modeCard}>
            <span className={s.modeIcon}><Icon name={m.icon} size={18} /></span>
            <span className={s.modeText}>
              <b>{m.label}</b>
              <small>{m.from} <span aria-hidden>→</span><span className="sr-only">to</span> {m.to}</small>
            </span>
          </span>
        </label>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ rank mode */

/** 1400000 → "14 lakh", 1250000 → "12.5 lakh"; under a lakh, the plain number. */
const lakhWords = (n: number) => (n >= 1e5 ? `${parseFloat((n / 1e5).toFixed(1))} lakh` : count(n));
function marksProblem(raw: string, max: number): string | null {
  if (!raw.trim()) return null;
  const v = Number(raw);
  if (!Number.isFinite(v)) return "Enter a number.";
  if (v < 0 || v > max) return `Marks are between 0 and ${max}.`;
  return null;
}
/** The "what if" step: a round number of marks that suits the paper's size. */
const boostStep = (max: number) => (max >= 600 ? 20 : max >= 250 ? 10 : 5);

/**
 * Rank predictor: pick the exam and category, enter marks, press Predict rank. The result (percentile, All-India rank,
 * category rank, what a few more marks would do) sits beside the marks→rank curve, and can go straight to the
 * college predictor. The exam, category and marks live in the URL, like the college predictor's.
 */
function RankMode({ exams, exam, submitted, canFind, onSubmit, onFind }: {
  exams: RankModel[]; exam: RankModel; submitted: { category: Category; marks: string } | null;
  canFind: (k: ExamKey) => boolean;
  onSubmit: (exam: ExamKey, category: Category, marks: string) => void;
  onFind: (exam: ExamKey, category: Category, value: string) => void;
}) {
  const [draftExam, setDraftExam] = useState<ExamKey>(exam.key);
  const [draftCat, setDraftCat] = useState<Category>(submitted?.category ?? "General");
  const [draftMarks, setDraftMarks] = useState(submitted?.marks ?? "");
  const [tried, setTried] = useState(false);
  useEffect(() => {
    setDraftExam(exam.key);
    if (submitted) { setDraftCat(submitted.category); setDraftMarks(submitted.marks); }
  }, [exam.key, submitted?.category, submitted?.marks]);

  const examId = useId(), catId = useId(), inputId = useId(), hintId = useId(), headId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const resultsRef = useRef<HTMLElement>(null);
  const scrollOnResult = useRef(false);
  const draft = exams.find((e) => e.key === draftExam) ?? exam;
  const problem = marksProblem(draftMarks, draft.max) ?? (tried && !draftMarks.trim() ? "Enter your marks." : null);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (!draftMarks.trim() || marksProblem(draftMarks, draft.max)) { inputRef.current?.focus(); return; }
    scrollOnResult.current = true;
    onSubmit(draftExam, draftCat, draftMarks.trim());
  };

  // Results: from what was submitted (the URL), not from the draft.
  const category = submitted?.category ?? "General";
  const m = submitted && !marksProblem(submitted.marks, exam.max) ? Number(submitted.marks) : null;
  const est = m === null ? null : rankEstimate(m, exam.curve, exam.candidates, exam.max);
  const catRank = est ? categoryRank(est.rank, category) : 0;
  const more = m === null ? 0 : Math.min(exam.max, Math.round(m) + boostStep(exam.max));
  const next = m === null ? null : rankEstimate(more, exam.curve, exam.candidates, exam.max);
  const gain = est && next ? est.rank - next.rank : 0;
  const pctText = !est ? "" : est.rank === 1 ? "100" : Math.min(est.percentile, 99.99).toFixed(2);
  // The college predictor takes a percentile for CAT and a category rank (the All-India rank for General) for the rest.
  const handoff = !est ? "" : exam.result === "pct" ? est.percentile.toFixed(2) : String(category === "General" ? est.rank : catRank);

  useEffect(() => {
    if (!scrollOnResult.current) return;
    scrollOnResult.current = false;
    const el = resultsRef.current;
    if (el && el.getBoundingClientRect().top > window.innerHeight * 0.6) el.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [exam.key, category, m]);

  return (
    <div className={s.finderWrap}>
      <form className={s.finder} onSubmit={submit} noValidate aria-label="Predict your rank">
        <div className={s.fGroup}>
          <label htmlFor={examId} className={s.fLabel}>Exam</label>
          <div className={s.selectWrap}>
            <select id={examId} value={draftExam} onChange={(e) => { setDraftExam(e.target.value as ExamKey); setDraftMarks(""); setTried(false); }}>
              {exams.map((e) => <option key={e.key} value={e.key}>{e.key} · out of {e.max}</option>)}
            </select>
            <Icon name="chevronDown" size={16} />
          </div>
        </div>
        <div className={s.fGroup}>
          <label htmlFor={catId} className={s.fLabel}>Category</label>
          <div className={s.selectWrap}>
            <select id={catId} value={draftCat} onChange={(e) => setDraftCat(e.target.value as Category)}>
              {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <Icon name="chevronDown" size={16} />
          </div>
        </div>
        <div className={s.fGroup}>
          <label htmlFor={inputId} className={s.fLabel}>Your marks</label>
          <div className={s.fInput} data-invalid={problem ? "" : undefined}>
            <input ref={inputRef} id={inputId} type="number" inputMode="decimal" min={0} max={draft.max} step="any"
              value={draftMarks} onChange={(e) => setDraftMarks(e.target.value)} placeholder={`e.g. ${draft.example}`}
              aria-describedby={hintId} aria-invalid={problem ? true : undefined} />
            <span className={s.affix}>/ {draft.max}</span>
          </div>
        </div>
        <Button type="submit" variant="primary" iconRight="arrowRight" className={s.submit}>Predict rank</Button>
        <p id={hintId} className={problem ? s.fError : "sr-only"} role={problem ? "alert" : undefined}>{problem ?? `Your expected marks, out of ${draft.max}.`}</p>
      </form>

      <section ref={resultsRef} className={s.results} aria-labelledby={headId}>
        {!est || m === null || !next ? (
          <div className={s.prompt}>
            <span className={s.promptIcon}><Icon name="calculator" size={24} /></span>
            <h2 id={headId}>Your rank will appear here</h2>
            <p>Choose your exam and category, enter your expected marks, then press <b>Predict rank</b>. You&apos;ll see your percentile, All-India rank and category rank.</p>
          </div>
        ) : (
          <div className={s.rankLayout}>
            <aside className={s.rankPanel} aria-label="Your result">
              <h2 id={headId} className="sr-only">Your {exam.key} result: {m} marks, {category}</h2>
              <div className={s.rankStats}>
                <div className={s.rStat} data-k="pct"><span>Percentile</span><b>{pctText}</b></div>
                <div className={s.rStat} data-k="rank"><span>All-India rank</span><b>{count(est.rank)}</b><small>of ~{lakhWords(exam.candidates)}</small></div>
                {category !== "General" && (
                  <div className={s.rStat} data-k="cat"><span>{category} rank</span><b>{count(catRank)}</b><small>estimated</small></div>
                )}
              </div>
              {more > m && gain > 0 && (
                <p className={s.boost}>
                  <span className={s.boostIcon} aria-hidden><Icon name="chart" size={15} /></span>
                  <span>With <b>{more - Math.round(m)} more marks</b> ({more}), your All-India rank would be about <b>{count(next.rank)}</b>, <em>{count(gain)} places higher</em>.</span>
                </p>
              )}
              {canFind(exam.key) && (
                <Button variant="primary" iconRight="arrowRight" className={s.rankCta} onClick={() => onFind(exam.key, category, handoff)}>
                  Find colleges for this {exam.result === "pct" ? "percentile" : "rank"}
                </Button>
              )}
              <details className={s.how}>
                <summary><Icon name="info" size={15} />How we estimate</summary>
                <p>
                  We read your percentile off {exam.real ? "the current" : "a sample"} {exam.key} marks-to-percentile curve and assume about {lakhWords(exam.candidates)} candidates.
                  {category !== "General" && " Your category rank is estimated from the share of candidates in your category."} Real
                  curves shift with each session and paper, so treat this as a range, not a promise.
                </p>
              </details>
            </aside>

            <MarksCurve exam={exam.key} marks={m} max={exam.max} curve={exam.curve} candidates={exam.candidates} real={exam.real} />
          </div>
        )}
      </section>
    </div>
  );
}
