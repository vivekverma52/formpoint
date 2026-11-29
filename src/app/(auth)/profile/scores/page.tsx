import type { Metadata } from "next";
import { getEntranceScores } from "@/lib/profile";
import { examName, getExams } from "@/lib/exams";
import type { EntranceScore } from "@/lib/backend/types";
import { loadProfile } from "../load";
import { ScoreForm } from "../ProfileForms";
import s from "../profile.module.css";

export const metadata: Metadata = { title: "Entrance scores" };
export const dynamic = "force-dynamic";

const fmt = (n: number | null) => (n === null || n === undefined ? null : n.toLocaleString("en-IN"));

export default async function ScoresPage() {
  const { token } = await loadProfile();
  const [scoresRes, exams] = await Promise.all([getEntranceScores(token).then((v) => ({ ok: true as const, v })).catch(() => ({ ok: false as const })), getExams()]);
  const names = new Map((exams ?? []).map((e) => [e.code, examName(e)]));
  const options = (exams ?? []).map((e) => ({ value: e.code, label: examName(e) })).sort((a, b) => a.label.localeCompare(b.label));
  const scores: EntranceScore[] = scoresRes.ok ? scoresRes.v : [];

  return (
    <>
      <section className={s.card} aria-labelledby="scores-title">
        <div className={s.cardHead}><div><h2 id="scores-title">Your entrance scores</h2><p>Used to suggest colleges that match your results.</p></div></div>
        {!scoresRes.ok ? <p className={s.notice} role="status">Your scores couldn&apos;t be loaded right now.</p>
          : scores.length === 0 ? <p className={s.muted}>No scores added yet.</p>
          : (
            <ul className={s.list}>
              {scores.map((x) => (
                <li key={`${x.examCode}-${x.examYear}-${x.session}`}>
                  <div>
                    <strong>{names.get(x.examCode) ?? x.examCode} · {x.examYear}{x.session ? ` · ${x.session.charAt(0)}${x.session.slice(1).toLowerCase()}` : ""}</strong>
                    <span>{[fmt(x.score) && `Score ${fmt(x.score)}`, fmt(x.percentile) && `${fmt(x.percentile)} percentile`, fmt(x.rankOverall) && `Rank ${fmt(x.rankOverall)}`, fmt(x.rankCategory) && `Category rank ${fmt(x.rankCategory)}`].filter(Boolean).join(" · ")}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
      </section>
      <section className={s.card} aria-labelledby="add-score-title">
        <div className={s.cardHead}><div><h2 id="add-score-title">Add or update a score</h2><p>Saving the same exam, year and session again replaces it.</p></div></div>
        <ScoreForm exams={options} />
      </section>
    </>
  );
}
