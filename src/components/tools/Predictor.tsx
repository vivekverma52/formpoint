"use client";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useId, useMemo, useState } from "react";
import { Badge, Button, EmptyState, Icon, Segmented, type IconName } from "@/components/ui";
import { Monogram } from "@/components/college/Monogram";
import { SaveButton } from "@/components/shortlist/ShortlistControls";
import { count, cutoffLabel, lakh, lpa } from "@/lib/format";
import { CATEGORIES, CATEGORY_RELAX, chanceFor, chanceTrack, closingFor, JEE_CANDIDATES, JEE_CURVE, jeeMainEstimate, marginText } from "@/lib/predictor";
import type { Category, Chance, CutoffUnit, Exam, ExamKey, Ownership, Stream } from "@/lib/types";
import type { PredictorConfigBundle } from "@/lib/backend/types";
import { MarksCurve } from "./MarksCurve";
import s from "./Predictor.module.css";

type RelaxTable = Record<Category, [number, number]>;
/** The JEE Main rank model: marks→percentile curve (descending) and candidate count, plus whether it came from the CMS. */
export interface JeeModel { curve: [number, number][]; candidates: number; real: boolean }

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
const CHANCE: Record<Chance, { label: string; icon: IconName; tone: "green" | "amber" | "red"; hint: string }> = {
  safe: { label: "Safe", icon: "check", tone: "green", hint: "comfortably better than last year's cutoff" },
  likely: { label: "Likely", icon: "target", tone: "amber", hint: "close to the cutoff, either side" },
  reach: { label: "Reach", icon: "trophy", tone: "red", hint: "beyond the cutoff; possible if cutoffs move" },
};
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

/** College + rank predictor. Mode and exam live in the URL so results are linkable. */
export function Predictor({ exams, colleges, predictorConfig }: { exams: Exam[]; colleges: PredictorCollege[]; predictorConfig?: PredictorConfigBundle | null }) {
  // Category relaxations and the JEE Main curve from the CMS (superadmin → Predictor), falling back to the sample values.
  const relaxTable = useMemo<RelaxTable>(() => {
    const t: RelaxTable = { ...CATEGORY_RELAX };
    for (const row of predictorConfig?.categoryRelax ?? []) {
      if (row.category in t) t[row.category as Category] = [Number(row.rankMult), Number(row.relax)];
    }
    return t;
  }, [predictorConfig]);
  const jee = useMemo<JeeModel>(() => {
    const rows = predictorConfig?.jeeCurve ?? [];
    return {
      curve: rows.length > 1 ? [...rows].sort((a, b) => b.marks - a.marks).map((p) => [p.marks, Number(p.percentile)]) : JEE_CURVE,
      candidates: predictorConfig?.jeeCandidates || JEE_CANDIDATES,
      real: rows.length > 1,
    };
  }, [predictorConfig]);
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const mode = params.get("mode") === "rank" ? "rank" : "college";
  const available = exams.filter((e) => colleges.some((c) => c.cutoff.exam === e.key));
  const exam = available.find((e) => e.key === params.get("exam")) ?? available.find((e) => e.key === "JEE Advanced") ?? available[0];

  const [category, setCategory] = useState<Category>("General");
  const [value, setValue] = useState(DEFAULTS[exam?.key ?? "JEE Main"] ?? "");
  const [marks, setMarks] = useState("160");

  const setParam = (patch: Record<string, string | null>) => {
    const sp = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(patch)) v === null ? sp.delete(k) : sp.set(k, v);
    router.replace(`${pathname}?${sp.toString()}`, { scroll: false });
  };

  return (
    <div className={s.page}>
      <header className={s.hero}>
        <div className={s.heroText}>
          <span className={s.eyebrow}><Icon name={mode === "rank" ? "calculator" : "target"} size={14} />{mode === "rank" ? "Rank predictor" : "College predictor"}</span>
          <h1 className={s.title}>
            {mode === "rank" ? <>Turn your marks into a <em>rank</em></> : <>Find colleges that match your <em>rank</em></>}
          </h1>
          <p className={s.lede}>
            {mode === "rank"
              ? "Estimate your JEE Main percentile and rank from expected marks, then see the colleges in reach."
              : "Pick your exam and category, enter your rank, and see where you're Safe, Likely or a Reach against last year's cutoffs."}
          </p>
        </div>
        <Segmented label="Predictor type" value={mode} onChange={(m) => setParam({ mode: m === "rank" ? "rank" : null })} className={s.modes}
          options={[{ value: "college", label: "College predictor" }, { value: "rank", label: "Rank predictor" }]} />
      </header>

      {mode === "rank" ? (
        <RankMode jee={jee} marks={marks} setMarks={setMarks} onFind={(rank) => { setValue(String(rank)); setParam({ mode: null, exam: "JEE Main" }); }} />
      ) : exam ? (
        <CollegeMode
          exams={available} exam={exam} colleges={colleges} relaxTable={relaxTable} category={category} setCategory={setCategory} value={value} setValue={setValue}
          setExam={(key) => { setValue(DEFAULTS[key] ?? ""); setParam({ exam: key }); }}
        />
      ) : (
        <EmptyState title="No exams with cutoff data yet." />
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ college mode */

function CollegeMode({ exams, exam, colleges, relaxTable, category, setCategory, value, setValue, setExam }: {
  exams: Exam[]; exam: Exam; colleges: PredictorCollege[]; relaxTable: RelaxTable;
  category: Category; setCategory: (c: Category) => void; value: string; setValue: (v: string) => void; setExam: (k: ExamKey) => void;
}) {
  const [filter, setFilter] = useState<"all" | Chance>("all");
  const [sort, setSort] = useState<"chance" | "nirf">("chance");
  const inputId = useId(), hintId = useId(), headId = useId();
  const unit = exam.unit;
  const problem = problemWith(value, unit);
  const v = value.trim() && !problem ? Number(value) : null;

  const pool = useMemo(() => colleges.filter((c) => c.cutoff.exam === exam.key), [colleges, exam.key]);
  const results = useMemo(() => {
    if (v === null) return [];
    return pool
      .map((c) => {
        const closing = closingFor(c.cutoff.close, c.cutoff.unit, category, relaxTable);
        return { c, closing, chance: chanceFor(v, closing, c.cutoff.unit) };
      })
      .sort((a, b) => (sort === "nirf" ? 0 : ORDER[a.chance] - ORDER[b.chance]) || a.c.nirf - b.c.nirf);
  }, [pool, v, category, sort, relaxTable]);

  const tally = Object.fromEntries(CHANCES.map((k) => [k, results.filter((r) => r.chance === k).length])) as Record<Chance, number>;
  const show = filter !== "all" && tally[filter] === 0 ? "all" : filter; // a filter that empties out falls back to All
  const shown = show === "all" ? results : results.filter((r) => r.chance === show);
  const perExam = (k: ExamKey) => colleges.filter((c) => c.cutoff.exam === k).length;
  const yours = unit === "rank" ? `rank ${count(v ?? 0)}` : cutoffLabel(v ?? 0, unit);

  return (
    <div className={s.layout}>
      <aside className={s.panel} aria-label="Your details">
        <Choices name="exam" legend="Exam" step={1} value={exam.key} onChange={(k) => setExam(k as ExamKey)}
          options={exams.map((e) => ({ value: e.key, label: e.key, meta: perExam(e.key) }))} />
        <Choices name="category" legend="Category" step={2} value={category} onChange={(c) => setCategory(c as Category)}
          options={CATEGORIES.map((c) => ({ value: c, label: c }))} />
        <div className={s.field}>
          <label htmlFor={inputId} className={s.legend}><span className={s.stepNo}>3</span>Your {UNIT[unit].label.toLowerCase()}</label>
          <div className={s.bigInput} data-invalid={problem ? "" : undefined}>
            {unit === "rank" && <span className={s.affix}>#</span>}
            <input id={inputId} type="number" inputMode="decimal" min={unit === "rank" ? 1 : 0} max={unit === "pct" ? 100 : undefined}
              step={unit === "pct" ? "0.1" : "1"} value={value} onChange={(e) => setValue(e.target.value)} placeholder={DEFAULTS[exam.key] ?? ""}
              aria-describedby={hintId} aria-invalid={problem ? true : undefined} />
            <span className={s.affix}>{UNIT[unit].suffix}</span>
          </div>
          <p id={hintId} className={s.hint} data-error={problem ? "" : undefined} role={problem ? "alert" : undefined}>{problem ?? UNIT[unit].hint}</p>
        </div>
        <details className={s.how}>
          <summary><Icon name="info" size={15} />How we predict</summary>
          <ul>
            {CHANCES.map((k) => <li key={k}><ChanceTag chance={k} /> {CHANCE[k].hint}.</li>)}
          </ul>
          <p>We compare your value with last year&apos;s closing value at each college, adjusted for your category. Cutoffs move every year, so treat this as a guide. Sample data.</p>
        </details>
      </aside>

      <section className={s.results} aria-labelledby={headId}>
        {v === null ? (
          <div className={s.prompt}>
            <span className={s.promptIcon}><Icon name="target" size={24} /></span>
            <h2 id={headId}>{problem ? "Check your " + UNIT[unit].label.toLowerCase() : `Enter your ${UNIT[unit].label.toLowerCase()}`}</h2>
            <p>We&apos;ll sort the {pool.length} colleges that accept {exam.key} into Safe, Likely and Reach.</p>
          </div>
        ) : (
          <>
            <div className={s.resHead}>
              <div>
                <h2 id={headId} className={s.resTitle}>{results.length} {results.length === 1 ? "college" : "colleges"} for {exam.key}</h2>
                <p className={s.resSub}>{category} · {yours}</p>
              </div>
              <Segmented size="sm" label="Sort by" value={sort} onChange={setSort}
                options={[{ value: "chance", label: "Best chance" }, { value: "nirf", label: "NIRF rank" }]} />
            </div>

            <div className={s.summary}>
              <div className={s.bar} role="img" aria-label={CHANCES.map((k) => `${tally[k]} ${CHANCE[k].label.toLowerCase()}`).join(", ")}>
                {CHANCES.map((k) => tally[k] > 0 && <span key={k} data-tone={k} style={{ flexGrow: tally[k] }} title={`${CHANCE[k].label}: ${tally[k]}`} />)}
              </div>
              <Choices name="show" legend="Show" hideLegend size="sm" value={show} onChange={(f) => setFilter(f as "all" | Chance)}
                options={[
                  { value: "all", label: "All", meta: results.length },
                  ...CHANCES.map((k) => ({ value: k, label: CHANCE[k].label, meta: tally[k], icon: CHANCE[k].icon, tone: k, disabled: tally[k] === 0 })),
                ]} />
              <p className={s.key} aria-hidden><i className={s.keyYou} /> You <i className={s.keyCut} /> Last year&apos;s cutoff</p>
            </div>
            <p className="sr-only" aria-live="polite">
              {results.length} colleges: {CHANCES.map((k) => `${tally[k]} ${CHANCE[k].label.toLowerCase()}`).join(", ")}.
            </p>

            <ul className={s.cards}>
              {shown.map(({ c, closing, chance }) => <ResultCard key={c.slug} c={c} closing={closing} chance={chance} value={v} category={category} />)}
            </ul>
          </>
        )}
      </section>
    </div>
  );
}

function ResultCard({ c, closing, chance, value, category }: { c: PredictorCollege; closing: number; chance: Chance; value: number; category: Category }) {
  const track = chanceTrack(value, closing, c.cutoff.unit, chance);
  return (
    <li className={s.card} data-chance={chance}>
      <Monogram text={c.short} size="sm" logo={c.logo} stream={c.stream} />
      <div className={s.cardBody}>
        <div className={s.cardTop}>
          <Link href={`/college/${c.slug}`} className={s.name}>{c.fullName}</Link>
          <ChanceTag chance={chance} />
        </div>
        <p className={s.meta}>{c.city}, {c.state} · {c.ownership} · NIRF #{c.nirf}</p>
        <div className={s.meter} aria-hidden>
          <span className={s.zones}>
            <span data-tone="safe" style={{ flexGrow: track.safeEnd }} />
            <span data-tone="likely" style={{ flexGrow: track.likelyEnd - track.safeEnd }} />
            <span data-tone="reach" style={{ flexGrow: 100 - track.likelyEnd }} />
          </span>
          <span className={s.cut} style={{ left: "50%" }} />
          <span className={s.you} data-tone={chance} style={{ left: `${Math.max(2, Math.min(98, track.pos))}%` }} />
        </div>
        <p className={s.margin}>
          <b>{marginText(value, closing, c.cutoff.unit)}</b>
          <span>Cutoff {cutoffLabel(closing, c.cutoff.unit)} ({category})</span>
        </p>
        <div className={s.cardFoot}>
          <span className={s.facts}>
            {c.feeFrom !== null && <span><Icon name="rupee" size={13} />Fees from {lakh(c.feeFrom)}/yr</span>}
            {c.averageLpa !== null && <span><Icon name="briefcase" size={13} />Avg package {lpa(c.averageLpa)}</span>}
          </span>
          <SaveButton slug={c.slug} name={c.name} />
        </div>
      </div>
    </li>
  );
}

function ChanceTag({ chance }: { chance: Chance }) {
  const k = CHANCE[chance];
  return <Badge shape="pill" tone={k.tone} className={s.tag}><Icon name={k.icon} size={12} />{k.label}</Badge>;
}

/* ------------------------------------------------------------------ rank mode */

/** 1400000 → "14 lakh", 1250000 → "12.5 lakh". */
const lakhWords = (n: number) => `${parseFloat((n / 1e5).toFixed(1))} lakh`;

function RankMode({ jee, marks, setMarks, onFind }: { jee: JeeModel; marks: string; setMarks: (m: string) => void; onFind: (rank: number) => void }) {
  const inputId = useId(), hintId = useId();
  const n = Number(marks);
  const ok = marks.trim() !== "" && Number.isFinite(n) && n >= 0 && n <= 300;
  const m = ok ? n : 0;
  const est = jeeMainEstimate(m, jee.curve, jee.candidates);
  return (
    <div className={s.layout}>
      <aside className={s.panel} aria-label="Your marks">
        <div className={s.field}>
          <label htmlFor={inputId} className={s.legend}><span className={s.stepNo}>1</span>Expected JEE Main marks</label>
          <div className={s.bigInput} data-invalid={!ok && marks.trim() ? "" : undefined}>
            <input id={inputId} type="number" inputMode="numeric" min={0} max={300} value={marks} onChange={(e) => setMarks(e.target.value)}
              aria-describedby={hintId} aria-invalid={!ok && marks.trim() ? true : undefined} />
            <span className={s.affix}>/ 300</span>
          </div>
          <input type="range" min={0} max={300} step={1} value={m} onChange={(e) => setMarks(e.target.value)} className={s.slider}
            aria-label="Expected marks" style={{ ["--fill" as string]: `${(m / 300) * 100}%` }} />
          <p id={hintId} className={s.hint} data-error={!ok && marks.trim() ? "" : undefined}>
            {!ok && marks.trim() ? "Marks are between 0 and 300." : "Type your marks or drag the slider."}
          </p>
        </div>
        <details className={s.how}>
          <summary><Icon name="info" size={15} />How we estimate</summary>
          <p>
            We read your percentile off {jee.real ? "our current" : "a sample"} marks-to-percentile curve and assume about {lakhWords(jee.candidates)} candidates.
            Real curves shift by session and paper difficulty, so treat it as a range, not a promise.
          </p>
        </details>
      </aside>

      <section className={s.results} aria-label="Your estimate">
        <div className={s.stats}>
          <div className={s.stat}><span>Percentile</span><b>{est.percentile.toFixed(2)}</b></div>
          <div className={s.stat}><span>Expected rank (CRL)</span><b>{count(est.rank)}</b><small>of about {lakhWords(jee.candidates)} candidates</small></div>
        </div>
        <MarksCurve marks={m} curve={jee.curve} candidates={jee.candidates} real={jee.real} />
        <div className={s.cta}>
          <p>Percentile climbs steeply above 150 marks: there, each extra mark is worth thousands of ranks.</p>
          <Button variant="primary" iconRight="arrowRight" onClick={() => onFind(est.rank)}>Find colleges at this rank</Button>
        </div>
      </section>
    </div>
  );
}

/* ------------------------------------------------------------------ chips */

type Opt = { value: string; label: string; meta?: number; icon?: IconName; tone?: Chance; disabled?: boolean };

/** One-tap choices as real radio buttons (arrow keys, screen readers and forms all work), styled as chips. */
function Choices({ name, legend, step, value, options, onChange, size = "md", hideLegend }: {
  name: string; legend: string; step?: number; value: string; options: Opt[]; onChange: (v: string) => void; size?: "sm" | "md"; hideLegend?: boolean;
}) {
  const group = useId();
  return (
    <fieldset className={s.field}>
      <legend className={hideLegend ? "sr-only" : s.legend}>{step && <span className={s.stepNo}>{step}</span>}{legend}</legend>
      <div className={s.choices} data-size={size}>
        {options.map((o) => (
          <label key={o.value} className={s.choice}>
            <input type="radio" name={`${name}-${group}`} value={o.value} checked={o.value === value} disabled={o.disabled} onChange={() => onChange(o.value)} />
            <span className={s.chip} data-tone={o.tone}>
              {o.icon && <Icon name={o.icon} size={14} />}
              {o.label}
              {o.meta !== undefined && <small>{o.meta}</small>}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
