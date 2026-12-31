import Link from "next/link";
import { Badge, Button } from "@/components/ui";
import { ApplyButton } from "@/components/shortlist/Apply";
import { CompareButton, SaveButton } from "@/components/shortlist/ShortlistControls";
import { lakh } from "@/lib/format";
import { KNOWN_LOGOS } from "@/lib/data/known-logos";
import type { RankedCollege } from "@/lib/rankings-live";
import { Monogram } from "./Monogram";
import s from "./CollegeRow.module.css";

const OWNERSHIP_LABEL: Record<string, string> = {
  CENTRAL_GOVT: "Central government",
  STATE_GOVT: "State government",
  PRIVATE: "Private",
  PRIVATE_AIDED: "Private aided",
  PPP: "Public–private partnership",
};

const initials = (name: string) => {
  const letters = name.split(/\s+/).map((w) => w[0]).filter((c): c is string => !!c && /[A-Za-z]/.test(c)).slice(0, 2).join("");
  return letters ? letters.toUpperCase() : name.slice(0, 2).toUpperCase();
};

export interface CollegeRowProps {
  college: RankedCollege;
  /** Position in the ranked list (1-based). */
  position: number;
}

/**
 * Listing result row -- real data only. Earlier version carried five KPIs (avg/highest package,
 * fee payback, rating) backed by a fake per-college dataset; the real rankings API only has
 * per-institution fees and a real (possibly absent) review average, so this only shows those two,
 * plus every real ranking-agency badge from `ranks` instead of one fabricated NIRF number.
 */
export function CollegeRow({ college: c, position }: CollegeRowProps) {
  const feeYr = c.feesPerYearPaise != null ? lakh(c.feesPerYearPaise / 100) : null;
  const rankBadges = Object.entries(c.ranks);

  return (
    <article className={s.row} aria-labelledby={`c-${c.slug}`}>
      <div className={s.rank} aria-label={`Position ${position}`}>#{position}</div>
      <Monogram text={initials(c.name)} logo={KNOWN_LOGOS[c.slug]} />
      <div className={s.main}>
        <h3 id={`c-${c.slug}`} className={s.title}><Link href={`/college/${c.slug}`}>{c.name}</Link></h3>
        <p className={s.loc}>{[c.city, c.stateName].filter(Boolean).join(", ") || "Location on file"}</p>
        <div className={s.tags}>
          {rankBadges.map(([body, rank]) => <Badge key={body} tone="blue">{body} #{rank}</Badge>)}
          {c.ownership && <Badge>{OWNERSHIP_LABEL[c.ownership] ?? c.ownership}</Badge>}
        </div>
        <dl className={s.kpis}>
          <div><dt>Fee / yr</dt><dd>{feeYr ?? "Not reported yet"}</dd></div>
          <div><dt>Rating</dt><dd>{c.averageRating != null ? `${c.averageRating.toFixed(1)} / 5 (${c.reviewCount})` : "No ratings yet"}</dd></div>
        </dl>
      </div>
      <div className={s.actions}>
        <ApplyButton size="sm" targets={[{ slug: c.slug, name: c.name }]}>Apply now</ApplyButton>
        <div className={s.pair}>
          <CompareButton slug={c.slug} name={c.name} />
          <SaveButton slug={c.slug} name={c.name} />
        </div>
        <Button size="sm" href={`/college/${c.slug}`}>View college</Button>
      </div>
    </article>
  );
}
