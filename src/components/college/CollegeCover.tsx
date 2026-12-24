/**
 * College page top and feature blocks: a campus-photo cover with an overlapping info card, the "average package"
 * band for Placements, and ranking cards. Server components (the action buttons inside are client).
 */
import Image from "next/image";
import { Icon, Stars } from "@/components/ui";
import { ApplyButton } from "@/components/shortlist/Apply";
import { CompareButton, SaveButton } from "@/components/shortlist/ShortlistControls";
import { COLLEGE_PHOTOS } from "@/lib/data/college-photos";
import { count } from "@/lib/format";
import { formpointRank } from "@/lib/formpoint-rank";
import { agencyRanks } from "@/lib/rankings";
import type { College } from "@/lib/types";
import { Monogram } from "./Monogram";
import s from "./CollegeCover.module.css";

export function CollegeCover({ college: c }: { college: College }) {
  const photo = COLLEGE_PHOTOS[c.slug];
  const rank = formpointRank(c.slug);
  const facts: [string, string][] = [
    ...(rank ? [["FormPoint rank", `#${rank}`] as [string, string]] : []),
    ["Rating", `${c.rating} / 5`],
    ["Established", String(c.established)],
    ["Ownership", c.ownership],
  ];
  return (
    <section className={s.cover} aria-labelledby="college-title">
      <div className={s.photoBox}>
        {photo ? (
          <>
            <Image className={s.photo} src={photo.src} alt={`${c.name} campus`} fill priority sizes="(max-width: 1240px) 100vw, 1240px" />
            <p className={s.credit}>
              <a href={photo.source} target="_blank" rel="noopener noreferrer">Photo: {photo.by}</a>,{" "}
              <a href={photo.licenseUrl} target="_blank" rel="noopener noreferrer">{photo.license}</a>, cropped
            </p>
          </>
        ) : (
          /* No campus photo yet: a brand-coloured cover with the college's initials. */
          <div className={s.fallback} aria-hidden><span>{c.short}</span></div>
        )}
      </div>

      <div className={s.card}>
        <div className={s.id}>
          <Monogram text={c.short} size="xl" logo={c.logo} />
          <div className={s.idText}>
            <h1 id="college-title">{c.name}</h1>
            <p className={s.place}><Icon name="pin" size={15} /> {c.city}, {c.state}{c.fullName !== c.name && <span className={s.full}> · {c.fullName}</span>}</p>
            <p className={s.rating}><Stars value={c.rating} /> <span>{count(c.ratingCount)} ratings</span></p>
          </div>
        </div>
        <dl className={s.facts}>
          {facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
        </dl>
        <div className={s.actions}>
          <ApplyButton targets={[{ slug: c.slug, name: c.name }]} iconRight="arrowRight">Apply for admission</ApplyButton>
          <ApplyButton variant="secondary" iconLeft="download" targets={[{ slug: c.slug, name: c.name }]}>Get brochure</ApplyButton>
          <CompareButton slug={c.slug} name={c.name} size="md" />
          <SaveButton slug={c.slug} name={c.name} withLabel size="md" />
        </div>
        <p className={s.source}>Data verified {c.updatedAt} · Source: {c.source}</p>
      </div>
    </section>
  );
}

/** Placements headline: the average package in large type, with the highest offer and placement rate beside it. */
export function PlacementBand({ college: c }: { college: College }) {
  if (!c.averageLpa) return null;
  return (
    <div className={s.band}>
      <div className={s.bandMain}>
        <b>₹{c.averageLpa} lakh</b>
        <span>Average package a year</span>
      </div>
      <dl className={s.bandSide}>
        {c.highestLpa !== null && <div><dt>Highest offer</dt><dd>₹{c.highestLpa} lakh</dd></div>}
        {c.placedPct !== null && <div><dt>Students placed</dt><dd>{c.placedPct}%</dd></div>}
      </dl>
    </div>
  );
}

/** One card per ranking agency. NIRF comes from college data; the others are sample values (labelled as such). */
export function RankingCards({ college: c }: { college: College }) {
  const ranks = agencyRanks(c);
  return (
    <>
      <ul className={s.ranks}>
        {ranks.map(({ agency, rank, total }) => (
          <li key={agency.key} className={s.rankCard} data-real={agency.key === "nirf" ? "" : undefined}>
            <b>#{rank}</b>
            <span className={s.agency}>{agency.name}</span>
            <span className={s.rankMeta}>{c.stream} · {agency.year}{total ? ` · out of ${total}` : ""}</span>
            {agency.key !== "nirf" && <span className={s.sample}>Sample figure</span>}
          </li>
        ))}
      </ul>
      <p className={s.rankNote}>NIRF is the Government of India&apos;s official ranking. The other agencies&apos; ranks are sample values until their data is connected.</p>
    </>
  );
}
