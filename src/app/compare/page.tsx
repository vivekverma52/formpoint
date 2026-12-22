import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs, Container, EmptyState, Icon } from "@/components/ui";
import {
  directoryCollegeHref, getCollegeCourses, getCollegePlacements, getCollegeRankings, getDirectoryCollege,
  ownershipLabel, searchDirectory, typeLabel,
  type PlacementRow, type RankingEntry,
} from "@/lib/directory";
import type { CollegeDetail } from "@/lib/backend/types";
import { rupees } from "@/lib/format";
import { ToolHero } from "@/components/tools/ToolHero";
import s from "./compare.module.css";

export const metadata: Metadata = {
  title: "Compare colleges",
  description: "Compare real institutions from FormPoint's live directory on accreditation rank, course fees and placements.",
  alternates: { canonical: "/compare" },
  robots: { index: false, follow: true },
};

const MAX_COMPARE = 3;

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() || undefined;

function parseIds(sp: Record<string, string | string[] | undefined>): string[] {
  const raw = one(sp.ids) ?? "";
  const ids = raw.split(",").map((x) => x.trim()).filter(Boolean);
  return [...new Set(ids)].slice(0, MAX_COMPARE);
}

function idsHref(ids: string[], action: { add?: string; remove?: string }, q?: string) {
  let next = ids;
  if (action.remove) next = next.filter((x) => x !== action.remove);
  if (action.add && !next.includes(action.add) && next.length < MAX_COMPARE) next = [...next, action.add];
  const sp = new URLSearchParams();
  if (next.length) sp.set("ids", next.join(","));
  if (q) sp.set("q", q);
  const qs = sp.toString();
  return `/compare${qs ? `?${qs}` : ""}`;
}

/** Most recent NIRF rank if one exists, else the most recent rank from any accreditation body. No rating concept exists in the schema -- this is the real substitute. */
function bestRank(rankings: RankingEntry[]) {
  if (rankings.length === 0) return null;
  const byYearDesc = [...rankings].sort((a, b) => (b.year ?? 0) - (a.year ?? 0));
  const pick = byYearDesc.find((r) => r.agency === "NIRF") ?? byYearDesc[0]!;
  return { body: pick.agency, value: pick.result, year: pick.year ?? 0 };
}

function cheapestTuitionPaise(courses: { feeByYear: { component: string; amountPaise: number }[] }[]) {
  const amounts = courses.flatMap((c) => c.feeByYear.filter((f) => f.component === "TUITION").map((f) => f.amountPaise));
  return amounts.length ? Math.min(...amounts) : null;
}

type Compared = {
  college: CollegeDetail;
  rank: { body: string; value: string; year: number } | null;
  feeFromPaise: number | null;
  medianSalaryPaise: number | null;
  studentsPlaced: number | null;
  placementYear: string | null;
};

async function loadCompared(id: string): Promise<Compared | null> {
  const [college, rankings, courses, placements] = await Promise.all([
    getDirectoryCollege(id), getCollegeRankings(id), getCollegeCourses(id), getCollegePlacements(id),
  ]);
  if (!college) return null;
  const latestPlacement = [...placements].sort((a, b) => (b.year ?? "").localeCompare(a.year ?? ""))[0] as PlacementRow | undefined;
  return {
    college,
    rank: bestRank(rankings),
    feeFromPaise: cheapestTuitionPaise(courses),
    medianSalaryPaise: latestPlacement?.median != null ? Math.round(latestPlacement.median * 100) : null,
    studentsPlaced: latestPlacement?.placed ?? null,
    placementYear: latestPlacement?.year ?? null,
  };
}

export default async function ComparePage({ searchParams }: Props) {
  const sp = await searchParams;
  const ids = parseIds(sp);
  const q = one(sp.q)?.slice(0, 80);

  const [compared, searchResult] = await Promise.all([
    Promise.all(ids.map(loadCompared)),
    q ? searchDirectory({ q, page: 1 }) : Promise.resolve(null),
  ]);
  const items = compared.filter((c): c is Compared => c !== null);

  return (
    <Container>
      <Breadcrumbs items={[{ name: "Home", href: "/" }, { name: "Compare" }]} />
      <ToolHero
        icon="compare"
        eyebrow="Tools · live directory"
        title={<>Compare colleges, <em>side by side</em></>}
        description="Search the real 88,000+ college directory and pick up to three. Fee and placement rows read “Not available yet” until that college publishes the figure — never a guess."
        right={<span className={s.slots}>{items.length} / {MAX_COMPARE} slots</span>}
        className={s.heroGap}
      />

      <form action="/compare" method="get" className={s.search} role="search">
        <input type="hidden" name="ids" value={ids.join(",")} />
        <Icon name="search" size={18} />
        <input type="search" name="q" defaultValue={q} placeholder="Search by college name, e.g. “Anna University”" autoComplete="off" />
        <button type="submit">Search</button>
      </form>

      {searchResult && (
        searchResult.ok && searchResult.items.length > 0 ? (
          <ul className={s.results}>
            {searchResult.items.slice(0, 8).map((c) => (
              <li key={c.id}>
                <span>{c.name} <span className="mute">· {[c.districtName, c.stateName].filter(Boolean).join(", ")}</span></span>
                {ids.includes(c.id) ? (
                  <Link href={idsHref(ids, { remove: c.id }, q)} className={s.remove}>Remove</Link>
                ) : ids.length >= MAX_COMPARE ? (
                  <span className="mute">Slots full</span>
                ) : (
                  <Link href={idsHref(ids, { add: c.id }, q)} className={s.add}>Add to compare</Link>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState title="No colleges match that search." description="Try a different name." />
        )
      )}

      {items.length === 0 ? (
        <EmptyState title="Nothing to compare yet." description="Search above and add up to three colleges." />
      ) : (
        <div className={s.tableWrap}>
          <table className={s.table}>
            <caption className="sr-only">Comparison of {items.map((c) => c.college.name).join(", ")}</caption>
            <thead>
              <tr>
                <td />
                {items.map((c) => (
                  <th key={c.college.id} scope="col">
                    <Link href={directoryCollegeHref(c.college)}>{c.college.name}</Link>
                    <br />
                    <Link href={idsHref(ids, { remove: c.college.id }, q)} className={s.remove}>Remove</Link>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr><th scope="row">Type</th>{items.map((c) => <td key={c.college.id}>{typeLabel(c.college.institutionType)}</td>)}</tr>
              <tr><th scope="row">Ownership</th>{items.map((c) => <td key={c.college.id}>{c.college.ownership ? ownershipLabel(c.college.ownership) : "—"}</td>)}</tr>
              <tr><th scope="row">Established</th>{items.map((c) => <td key={c.college.id} className="num">{c.college.establishedYear ?? "—"}</td>)}</tr>
              <tr><th scope="row">Ranking</th>{items.map((c) => <td key={c.college.id} className="num">{c.rank ? `${c.rank.body} #${c.rank.value} (${c.rank.year})` : "Not ranked yet"}</td>)}</tr>
              <tr><th scope="row">Fees from / yr</th>{items.map((c) => <td key={c.college.id} className="num">{c.feeFromPaise != null ? rupees(c.feeFromPaise) : "Not available yet"}</td>)}</tr>
              <tr><th scope="row">Median package</th>{items.map((c) => <td key={c.college.id} className="num">{c.medianSalaryPaise != null ? `${rupees(c.medianSalaryPaise)} (${c.placementYear})` : "Not available yet"}</td>)}</tr>
              <tr><th scope="row">Students placed</th>{items.map((c) => <td key={c.college.id} className="num">{c.studentsPlaced ?? "Not available yet"}</td>)}</tr>
              <tr><th scope="row">District / State</th>{items.map((c) => <td key={c.college.id}>{[c.college.districtName, c.college.stateName].filter(Boolean).join(", ") || "—"}</td>)}</tr>
            </tbody>
          </table>
        </div>
      )}
    </Container>
  );
}
