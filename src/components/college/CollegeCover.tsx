/**
 * College page top and feature blocks: an info card, the Placements headline band, and ranking
 * cards. Real data only -- see `lib/college-detail.ts`'s own doc comment: most of our 86k+ real
 * institutions only have identity + maybe a ranking, so every stat here is honestly null-safe.
 */
import { Icon } from "@/components/ui";
import { ApplyButton } from "@/components/shortlist/Apply";
import { CompareButton, SaveButton } from "@/components/shortlist/ShortlistControls";
import { count, rupees } from "@/lib/format";
import { KNOWN_LOGOS } from "@/lib/data/known-logos";
import type { RealCollege } from "@/lib/college-detail";
import { Monogram } from "./Monogram";
import s from "./CollegeCover.module.css";

const OWNERSHIP_LABEL: Record<string, string> = {
  CENTRAL_GOVT: "Central government", STATE_GOVT: "State government",
  PRIVATE: "Private", PRIVATE_AIDED: "Private aided", PPP: "Public–private partnership",
};
const initials = (name: string) => {
  const letters = name.split(/\s+/).map((w) => w[0]).filter((ch): ch is string => !!ch && /[A-Za-z]/.test(ch)).slice(0, 2).join("");
  return letters ? letters.toUpperCase() : name.slice(0, 2).toUpperCase();
};

export function CollegeCover({ college: c }: { college: RealCollege }) {
  const place = [c.districtName, c.stateName].filter(Boolean).join(", ") || "Location on file";
  const facts: [string, string][] = [
    ...(c.establishedYear ? [["Established", String(c.establishedYear)] as [string, string]] : []),
    ...(c.ownership ? [["Ownership", OWNERSHIP_LABEL[c.ownership] ?? c.ownership] as [string, string]] : []),
    ...(c.institutionType ? [["Type", c.institutionType] as [string, string]] : []),
  ];
  return (
    <section className={s.cover} aria-labelledby="college-title">
      <div className={s.photoBox}>
        <div className={s.fallback} aria-hidden><span>{initials(c.shortName ?? c.name)}</span></div>
      </div>

      <div className={s.card}>
        <div className={s.id}>
          <Monogram text={initials(c.shortName ?? c.name)} size="xl" logo={KNOWN_LOGOS[c.slug]} />
          <div className={s.idText}>
            <h1 id="college-title">{c.name}</h1>
            <p className={s.place}><Icon name="pin" size={15} /> {place}</p>
            <p className={s.rating}>
              {c.averageRating != null ? <>{c.averageRating.toFixed(1)} / 5 <span>({count(c.reviewCount)} ratings)</span></> : <span className="mute">No ratings yet</span>}
            </p>
          </div>
        </div>
        {facts.length > 0 && (
          <dl className={s.facts}>{facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
        )}
        <div className={s.actions}>
          <ApplyButton targets={[{ slug: c.slug, name: c.name }]} iconRight="arrowRight">Apply for admission</ApplyButton>
          <CompareButton slug={c.slug} name={c.name} size="md" />
          <SaveButton slug={c.slug} name={c.name} withLabel size="md" />
        </div>
        {c.verificationStatus && <p className={s.source}>Verification: {c.verificationStatus.replace(/_/g, " ").toLowerCase()}</p>}
      </div>
    </section>
  );
}

/** Placements headline: shows real reported figures only, or an honest empty state. */
export function PlacementBand({ college: c }: { college: RealCollege }) {
  const withSalary = c.placements.find((p) => p.medianSalaryPaise != null || p.highestSalaryPaise != null);
  if (!withSalary) return <p className="mute">No placement figures reported for this institution yet.</p>;
  return (
    <div className={s.band}>
      <div className={s.bandMain}>
        <b>{withSalary.medianSalaryPaise != null ? rupees(withSalary.medianSalaryPaise) : rupees(withSalary.highestSalaryPaise)}</b>
        <span>{withSalary.medianSalaryPaise != null ? "Median package" : "Highest package"} · {withSalary.academicYear}</span>
      </div>
      <dl className={s.bandSide}>
        {withSalary.highestSalaryPaise != null && withSalary.medianSalaryPaise != null && <div><dt>Highest offer</dt><dd>{rupees(withSalary.highestSalaryPaise)}</dd></div>}
        {withSalary.placedPct != null && <div><dt>Students placed</dt><dd>{withSalary.placedPct}%</dd></div>}
        {withSalary.sourceUrl && <div><dt>Source</dt><dd><a href={withSalary.sourceUrl} target="_blank" rel="noopener noreferrer">Official disclosure</a></dd></div>}
      </dl>
    </div>
  );
}

/** One card per real ranking row this institution actually has -- NIRF/Outlook/NAAC etc, whatever `ranks` carries. */
export function RankingCards({ college: c }: { college: RealCollege }) {
  if (c.rankings.length === 0) return <p className="mute">No official ranking on file for this institution yet.</p>;
  return (
    <ul className={s.ranks}>
      {c.rankings.map((r) => (
        <li key={r.id} className={s.rankCard}>
          <b>{/^\d+$/.test(r.gradeOrRank ?? "") ? `#${r.gradeOrRank}` : (r.gradeOrRank ?? "—")}</b>
          <span className={s.agency}>{r.body}</span>
          <span className={s.rankMeta}>{[r.category, r.year].filter(Boolean).join(" · ")}</span>
        </li>
      ))}
    </ul>
  );
}
