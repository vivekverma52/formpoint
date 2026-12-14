import { Medal, Plus, Trophy } from "lucide-react";
import type { Metadata } from "next";
import { Alert } from "@/components/shadcn/alert";
import { Stagger, StaggerLi } from "@/components/shadcn/motion";
import { SectionCard } from "@/components/app-shell/SectionCard";
import { getEntranceScores } from "@/lib/profile";
import { examName, getExams } from "@/lib/exams";
import type { EntranceScore } from "@/lib/backend/types";
import { loadProfile } from "../load";
import { ScoreForm } from "../ProfileForms";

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
      <SectionCard id="scores" icon={<Trophy />} tone="amber" title="Your entrance scores" description="Used to suggest colleges that match your results.">
        {!scoresRes.ok ? <Alert tone="warning">Your scores couldn&apos;t be loaded right now.</Alert>
          : scores.length === 0 ? (
            <div className="grid place-items-center gap-2 rounded-2xl border border-dashed border-border px-6 py-10 text-center">
              <span className="grid size-12 place-items-center rounded-2xl bg-warning/12 text-warning"><Medal className="size-6" aria-hidden /></span>
              <p className="m-0 font-semibold text-foreground">No scores added yet</p>
              <p className="m-0 text-sm text-muted-foreground">Add your JEE, NEET, CUET or other results below.</p>
            </div>
          ) : (
            <Stagger className="grid gap-2.5" delay={0.15}>
              {scores.map((x) => {
                const stats = [
                  ["Score", fmt(x.score)], ["Percentile", fmt(x.percentile)], ["Rank", fmt(x.rankOverall)], ["Category rank", fmt(x.rankCategory)],
                ].filter(([, v]) => v) as [string, string][];
                return (
                  <StaggerLi key={`${x.examCode}-${x.examYear}-${x.session}`} className="flex list-none flex-wrap items-center gap-4 rounded-2xl border border-border bg-background/40 p-4">
                    <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand text-sm font-bold text-white">{String(x.examYear).slice(-2)}</span>
                    <div className="min-w-0 flex-1">
                      <p className="m-0 font-semibold text-foreground">{names.get(x.examCode) ?? x.examCode}</p>
                      <p className="m-0 text-[13px] text-muted-foreground">{x.examYear}{x.session ? ` · ${x.session.charAt(0)}${x.session.slice(1).toLowerCase()} session` : ""}</p>
                    </div>
                    <dl className="m-0 flex flex-wrap gap-2">
                      {stats.map(([k, v]) => (
                        <div key={k} className="rounded-xl bg-muted px-3 py-1.5">
                          <dt className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">{k}</dt>
                          <dd className="m-0 text-sm font-bold text-foreground tabular-nums">{v}</dd>
                        </div>
                      ))}
                    </dl>
                  </StaggerLi>
                );
              })}
            </Stagger>
          )}
      </SectionCard>
      <SectionCard id="add-score" icon={<Plus />} title="Add or update a score" description="Saving the same exam, year and session again replaces it." delay={0.16}>
        <ScoreForm exams={options} />
      </SectionCard>
    </>
  );
}
