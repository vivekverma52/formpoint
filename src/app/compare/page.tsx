import type { Metadata } from "next";
import Link from "next/link";
import type { CSSProperties } from "react";
import { Breadcrumbs, Container, Icon } from "@/components/ui";
import { directoryCollegeHref, getCollegeCourses, getCollegePlacements, getCollegeRankings, getDirectoryCollege } from "@/lib/directory";
import { getCompareSuggestions, searchComparePicks, type ComparePick } from "@/lib/compare-pool";
import { badgeLetters, shortCollegeName } from "@/lib/college-names";
import { MAX_COMPARE, PARAMS, cellsFor, parseParams, sharedNirfList, verdict, type Cell, type CollegeData, type ParamKey } from "@/lib/compare";
import type { CollegeDetail } from "@/lib/backend/types";
import { ToolHero } from "@/components/tools/ToolHero";
import { CompareSlot } from "./CompareSlot";
import s from "./compare.module.css";

export const metadata: Metadata = {
  title: "Compare colleges",
  description: "Pick what matters to you (rank, fees, placements, ROI…), choose up to four colleges from FormPoint's live directory, and see which one comes out ahead.",
  alternates: { canonical: "/compare" },
  robots: { index: false, follow: true },
};

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };
/** `slots` is always MAX_COMPARE long: a college id, or null for an empty slot. `at` is the slot being searched from. */
type State = { slots: (string | null)[]; q?: string; at?: number; p: ParamKey[] };

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
const one = (v: string | string[] | undefined) => first(v)?.trim() || undefined;
/** Badge colours, one per slot. */
const HUES = ["#2563eb", "#7c3aed", "#ea580c", "#0d9488"];
/** Stream colours for the popular comparison cards (the same ones the home page uses). */
const STREAM_HUE: Record<string, string> = { Engineering: "#2563eb", Management: "#059669", Medical: "#e11d48", Law: "#0d9488" };
const SLOTS = Array.from({ length: MAX_COMPARE }, (_, i) => i);

/** `?ids=a,,b` keeps each college in its own slot (empty between commas); a repeated id is dropped. */
function parseSlots(raw: string | undefined): (string | null)[] {
  const seen = new Set<string>();
  const parts = (raw ?? "").split(",").slice(0, MAX_COMPARE).map((x) => {
    const id = x.trim();
    if (!id || seen.has(id)) return null;
    seen.add(id);
    return id;
  });
  return SLOTS.map((i) => parts[i] ?? null);
}

/** Every link keeps the whole state (parameters, colleges, search) and changes one thing. */
function href(st: State, change: { set?: [number, string]; clear?: number; clearAll?: boolean; pair?: [string, string]; toggle?: ParamKey; q?: string | null }) {
  let slots = [...st.slots];
  if (change.clearAll) slots = SLOTS.map(() => null);
  if (change.pair) slots = SLOTS.map((i) => change.pair![i] ?? null);
  if (change.set && !slots.includes(change.set[1])) slots[change.set[0]] = change.set[1];
  if (change.clear !== undefined) slots[change.clear] = null;
  let p = st.p;
  if (change.toggle) p = p.includes(change.toggle) ? p.filter((k) => k !== change.toggle) : [...p, change.toggle];
  const q = change.q === null ? undefined : change.q ?? st.q;
  const sp = new URLSearchParams();
  sp.set("p", PARAMS.filter((x) => p.includes(x.key)).map((x) => x.key).join(","));
  const ids = slots.map((x) => x ?? "").join(",").replace(/,+$/, "");
  if (ids) sp.set("ids", ids);
  if (q) {
    sp.set("q", q);
    if (st.at !== undefined) sp.set("at", String(st.at));
  }
  return `/compare?${sp.toString()}`;
}

type Compared = { slot: number; college: CollegeDetail; cells: Record<ParamKey, Cell> };

async function loadCollege(id: string): Promise<CollegeData | null> {
  const [college, rankings, courses, placements] = await Promise.all([
    getDirectoryCollege(id).catch(() => null), getCollegeRankings(id), getCollegeCourses(id), getCollegePlacements(id),
  ]);
  return college ? { college, rankings, courses, placements } : null;
}

const listWords = (xs: string[]) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);
const labelOf = (k: ParamKey) => PARAMS.find((p) => p.key === k)!.label;
const titleCase = (x: string) => x.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());

export default async function ComparePage({ searchParams }: Props) {
  const sp = await searchParams;
  const atRaw = Number(one(sp.at));
  const q = one(sp.q)?.slice(0, 80);
  const st: State = {
    slots: parseSlots(one(sp.ids)), q, p: parseParams(first(sp.p)),
    at: q && Number.isInteger(atRaw) && atRaw >= 0 && atRaw < MAX_COMPARE ? atRaw : undefined,
  };
  const [loaded, found, suggest] = await Promise.all([
    Promise.all(st.slots.map((id) => (id ? loadCollege(id) : Promise.resolve(null)))),
    st.q ? searchComparePicks(st.q) : Promise.resolve(null),
    getCompareSuggestions(),
  ]);
  // A college that no longer loads leaves its slot empty.
  const slots = loaded;
  const filled = SLOTS.filter((i) => slots[i]);
  const nirfList = sharedNirfList(filled.map((i) => slots[i]!.rankings));
  const items: Compared[] = filled.map((i) => ({ slot: i, college: slots[i]!.college, cells: cellsFor(slots[i]!, nirfList) }));
  const bySlot = new Map(items.map((c, n) => [c.slot, n]));
  const picked = PARAMS.filter((p) => st.p.includes(p.key));
  const v = verdict(items.map((c) => c.cells), st.p);
  // The name students use: "IIT Bombay", not "Indian Institute of Technology, Bombay".
  const short = (c: CollegeDetail) => shortCollegeName(c.name);
  // The slot a search lands in: the one it was typed in, else the first empty one.
  const searchSlot = st.at !== undefined && !slots[st.at] ? st.at : SLOTS.find((i) => !slots[i]);
  const showRows = items.length > 0 && picked.length > 0;
  const takenIds = items.map((c) => c.college.id);
  const pString = PARAMS.filter((x) => st.p.includes(x.key)).map((x) => x.key).join(",");
  // One college in: suggest others from its stream (by ranking), else the popular picks.
  const firstStreams = items.length === 1 ? suggest.pool.find((c) => c.id === items[0]!.college.id)?.streams ?? [] : [];
  const nextSlot = SLOTS.find((i) => !slots[i]);
  const alsoCompare: ComparePick[] = items.length === 1
    ? (firstStreams.length
        ? suggest.pool.filter((c) => c.streams.some((x) => firstStreams.includes(x))).sort((a, b) => a.order - b.order)
        : suggest.picks
      ).filter((c) => !takenIds.includes(c.id)).slice(0, 5)
    : [];

  return (
    <Container className={s.page}>
      <Breadcrumbs items={[{ name: "Home", href: "/" }, { name: "Compare" }]} />
      <ToolHero title={<>Compare colleges on <em>what matters to you</em></>} className={s.hero} />

      {/* What to compare on: every parameter in one horizontal row. */}
      <section className={s.bar} aria-label="What to compare on">
        <div className={s.barRow}>
          <span className={s.barLabel} id="cmp-on">Compare on<small>{picked.length} picked</small></span>
          <ul className={s.chips} aria-labelledby="cmp-on">
            {PARAMS.map((p) => {
              const on = st.p.includes(p.key);
              return (
                <li key={p.key}>
                  <Link href={href(st, { toggle: p.key })} scroll={false} className={s.chip} data-on={on ? "" : undefined}
                    style={{ "--pc": p.color } as CSSProperties} title={`${p.label}: ${p.hint}`}
                    aria-label={`${p.label}: ${p.hint}${on ? " (picked, select to remove)" : ""}`} aria-pressed={on}>
                    <Icon name={on ? "check" : p.icon} size={13} />
                    {p.short}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      <section className={s.answer} aria-labelledby="cmp-answer">
        <h2 id="cmp-answer" className="sr-only">Your answer</h2>
        <Verdict items={items} v={v} short={short} picked={picked.length} />

        {/* The board. Its header row is the "VS" bar: four slots, each one picks its own college. */}
        <div className={s.boardWrap}>
          <div className={s.board} role="table" aria-label={items.length ? `Comparison of ${items.map((c) => c.college.name).join(", ")}` : "College slots"}>
            <div className={s.row} role="row">
              <span className={s.corner} role="columnheader">
                <b>Colleges</b><small>{items.length} of {MAX_COMPARE} picked</small>
                {items.length > 0 && <Link href={href(st, { clearAll: true, q: null })} scroll={false} className={s.clearAll}>Clear all</Link>}
              </span>
              {SLOTS.map((i) => {
                const n = bySlot.get(i);
                const c = n !== undefined ? items[n]! : null;
                return (
                  <div key={i} className={s.head} role="columnheader" data-empty={c ? undefined : ""} style={{ "--hue": HUES[i] } as CSSProperties}>
                    {i > 0 && <span className={s.vs} aria-hidden>VS</span>}
                    {c ? (
                      <div className={s.slotCard}>
                        <span className={s.badge} aria-hidden>{badgeLetters(short(c.college))}</span>
                        <span className={s.headText}>
                          <Link href={directoryCollegeHref(c.college)} className={s.headName} title={c.college.name}>{short(c.college)}</Link>
                          <span className={s.headSub}>{[c.college.districtName && titleCase(c.college.districtName), c.college.stateName].filter(Boolean).join(", ")}</span>
                          {items.length > 1 && v.compared.length > 0 && (
                            <span className={s.winCount} data-lead={v.leaders.includes(n!) ? "" : undefined}>
                              {v.wins[n!]} of {v.compared.length} best
                            </span>
                          )}
                        </span>
                        <Link href={href(st, { clear: i, q: null })} scroll={false} className={s.headRemove} aria-label={`Remove ${c.college.name}`} title="Remove">
                          <Icon name="close" size={12} />
                        </Link>
                      </div>
                    ) : (
                      <CompareSlot slot={i} hue={HUES[i]!} slots={st.slots} p={pString} picks={suggest.picks} taken={takenIds}
                        initialQuery={searchSlot === i && found ? st.q : undefined} initialItems={searchSlot === i && found ? found.items : null} />
                    )}
                  </div>
                );
              })}
            </div>
            {showRows && picked.map((p) => (
              <div key={p.key} className={s.row} role="row">
                <span className={s.label} role="rowheader" style={{ "--pc": p.color } as CSSProperties}>
                  <span className={s.labelIcon} aria-hidden><Icon name={p.icon} size={14} /></span>
                  <span><b>{p.label}</b><small>{p.hint}</small></span>
                </span>
                {SLOTS.map((i) => {
                  const n = bySlot.get(i);
                  if (n === undefined) return <span key={i} className={s.cell} role="cell" data-blank=""><span aria-hidden>–</span></span>;
                  const cell = items[n]!.cells[p.key];
                  const win = v.best[p.key]?.includes(n);
                  return (
                    <span key={i} className={s.cell} role="cell" data-win={win ? "" : undefined} data-missing={cell.missing ? "" : undefined} data-fact={p.better ? undefined : ""}>
                      <b>{cell.text}</b>
                      {cell.sub && <small>{cell.sub}</small>}
                      {win && <span className={s.best}><Icon name="check" size={10} />Best</span>}
                    </span>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
        {/* One college in: one tap adds a likely second. */}
        {alsoCompare.length > 0 && nextSlot !== undefined && (
          <div className={s.also}>
            <span>Compare <b>{short(items[0]!.college)}</b> with</span>
            <ul>
              {alsoCompare.map((c) => (
                <li key={c.id}><Link href={href(st, { set: [nextSlot, c.id], q: null })} scroll={false} className={s.alsoChip}><Icon name="compare" size={12} /><span>{c.label}</span></Link></li>
              ))}
            </ul>
          </div>
        )}

        {/* Nothing picked yet: one tap loads a whole comparison. */}
        {items.length === 0 && suggest.pairs.length > 0 && (
          <div className={s.popular}>
            <div className={s.popHead}>
              <h3>Popular comparisons</h3>
              <span>Not sure where to start? One tap loads a whole comparison.</span>
            </div>
            <ul className={s.popGrid}>
              {suggest.pairs.map(({ stream, a, b }) => (
                <li key={`${a.id}-${b.id}`}>
                  <Link href={href(st, { pair: [a.id, b.id], q: null })} scroll={false} className={s.pop} style={{ "--sc": STREAM_HUE[stream] ?? "#2563eb" } as CSSProperties}
                    aria-label={`Compare ${a.label} and ${b.label}`}>
                    <span className={s.popStream}>{stream}</span>
                    <span className={s.popPair}>
                      <span className={s.popCollege}><span className={s.popBadge} style={{ "--hue": HUES[0] } as CSSProperties}>{badgeLetters(a.label)}</span><b>{a.label}</b><small>{a.place}</small></span>
                      <span className={s.popVs} aria-hidden>VS</span>
                      <span className={s.popCollege}><span className={s.popBadge} style={{ "--hue": HUES[1] } as CSSProperties}>{badgeLetters(b.label)}</span><b>{b.label}</b><small>{b.place}</small></span>
                    </span>
                    <span className={s.popGo} aria-hidden><Icon name="arrowRight" size={15} /></span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}

        {items.length > 1 && <p className={s.foot}>Figures come from each college&apos;s published data. “Not published yet” is never filled in with a guess, and doesn&apos;t count towards the answer.</p>}
      </section>
    </Container>
  );
}

/** The one-paragraph answer: who is best on most of the picked parameters, and on which. Before that, what to do next. */
function Verdict({ items, v, short, picked }: { items: Compared[]; v: ReturnType<typeof verdict>; short: (c: CollegeDetail) => string; picked: number }) {
  if (picked === 0 || items.length < 2) {
    return (
      <div className={s.verdict} data-tone="next">
        <span className={s.verdictIcon} aria-hidden><Icon name="compare" size={17} /></span>
        <p>
          {picked === 0 ? <><b>Pick at least one thing to compare on</b> in the row above, e.g. NIRF, Fees or ROI.</>
            : items.length === 0 ? <><b>Add two or more colleges</b> to see who comes out ahead. Type in any slot (IIT, IIM, AIIMS all work), or tap a popular comparison below.</>
            : <><b>Add one more college</b> to see who comes out ahead. Type in any empty slot, or tap a suggestion below.</>}
        </p>
      </div>
    );
  }
  const missing = v.missing.length ? <> Not enough published data yet for {listWords(v.missing.map(labelOf))}.</> : null;
  if (v.compared.length === 0) {
    return (
      <div className={s.verdict} data-tone="none">
        <span className={s.verdictIcon} aria-hidden><Icon name="info" size={17} /></span>
        <p><b>No winner yet.</b> These colleges haven&apos;t published enough of what you picked to compare them.{" "}
          Try adding <b>NIRF</b> or <b>NAAC</b> above; the facts below still help.</p>
      </div>
    );
  }
  const names = v.leaders.map((i) => short(items[i]!.college));
  // A tie is broken by NIRF rank when exactly one of the tied colleges is best there.
  const rankBest = (v.best.rank ?? []).filter((i) => v.leaders.includes(i));
  const rankLead = v.leaders.length > 1 && rankBest.length === 1 ? rankBest[0]! : null;
  const wonOn = (i: number) => v.compared.filter((k) => v.best[k]?.includes(i)).map(labelOf);
  return (
    <div className={s.verdict} data-tone={v.leaders.length === 1 ? "win" : "tie"}>
      <span className={s.verdictIcon} aria-hidden><Icon name="trophy" size={17} /></span>
      {v.leaders.length === 1 ? (
        <p>
          <b>{names[0]}</b> comes out ahead on what you picked: best on <b>{v.wins[v.leaders[0]!]} of {v.compared.length}</b> ({listWords(wonOn(v.leaders[0]!))}).{missing}
        </p>
      ) : (
        <p>
          <b>{listWords(names)}</b> are level, best on <b>{v.wins[v.leaders[0]!]} of {v.compared.length}</b> each.
          {rankLead !== null ? <> <b>{short(items[rankLead]!.college)}</b> edges it on NIRF rank.</> : " Compare the rows below to decide."}{missing}
        </p>
      )}
    </div>
  );
}
