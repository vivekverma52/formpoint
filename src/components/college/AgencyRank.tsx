import type { AgencyRank as AgencyRankData } from "@/lib/rankings";
import s from "./AgencyRank.module.css";

/**
 * One ranking, e.g. [India Today] "#1 out of 308 in India 2026".
 * The agency mark is a plain coloured text tag (not the agency's logo).
 */
export function AgencyRank({ data: { agency, rank, total } }: { data: AgencyRankData }) {
  return (
    <span className={s.wrap}>
      <span className={s.mark} data-agency={agency.key}>{agency.name}</span>
      <span className={s.text}>
        <b>#{rank}</b> out of {total} in India {agency.year}
      </span>
    </span>
  );
}
