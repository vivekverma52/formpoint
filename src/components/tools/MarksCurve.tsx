"use client";
import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { JEE_CANDIDATES, JEE_CURVE, jeeMainEstimate } from "@/lib/predictor";
import s from "./Predictor.module.css";

const H = 248;
const PAD = { t: 14, r: 18, b: 30, l: 42 };
const fmt = (n: number) => n.toLocaleString("en-IN");
const clampM = (m: number) => Math.max(0, Math.min(300, Math.round(m)));
const Y_TICKS: [number, string][] = [[1, "1"], [10, "10"], [100, "100"], [1e3, "1K"], [1e4, "10K"], [1e5, "1L"], [1e6, "10L"]];

/**
 * JEE Main marks → expected rank, one series (no legend). Rank sits on a log scale with rank 1 at the top, so the
 * line rises with marks and the steep part (above ~150 marks, thousands of ranks per mark) is visible; on a linear
 * percentile axis it flattens into the top edge. Hover, or focus + arrow keys, moves a crosshair; the table view
 * carries every curve point.
 */
export function MarksCurve({ marks, curve = JEE_CURVE, candidates = JEE_CANDIDATES, real = false }: {
  marks: number;
  /** Marks→percentile points, as in jeeMainEstimate (from the CMS when set, else the sample curve). */
  curve?: [number, number][];
  candidates?: number;
  /** True when the curve comes from the CMS rather than the built-in sample. */
  real?: boolean;
}) {
  const est = (mk: number) => jeeMainEstimate(mk, curve, candidates);
  /** Rank at every 2 marks, from the same estimate the stat tiles use. */
  const samples = useMemo(() => Array.from({ length: 151 }, (_, i) => [i * 2, jeeMainEstimate(i * 2, curve, candidates).rank] as const), [curve, candidates]);
  const logMax = Math.log10(Math.max(10, candidates));
  /** The curve's own points, best marks first, for the table view. */
  const table = useMemo(() => [...curve].sort((a, b) => b[0] - a[0]), [curve]);
  const box = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(560);
  const [hover, setHover] = useState<number | null>(null);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => e && setW(Math.max(260, Math.round(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const iw = w - PAD.l - PAD.r, ih = H - PAD.t - PAD.b;
  const x = (m: number) => PAD.l + (m / 300) * iw;
  const y = (rank: number) => PAD.t + (Math.log10(Math.max(1, rank)) / logMax) * ih;
  const line = samples.map(([m, r], i) => `${i ? "L" : "M"}${x(m).toFixed(1)},${y(r).toFixed(1)}`).join("");
  const area = `${line}L${x(300)},${y(candidates)}L${x(0)},${y(candidates)}Z`;
  const xTicks = w < 420 ? [0, 100, 200, 300] : [0, 50, 100, 150, 200, 250, 300];

  const m = clampM(marks);
  const you = est(m);
  const at = hover === null ? null : { m: hover, ...est(hover) };
  /* The line climbs to the right of the dot, so the label sits up-left where the plot is empty; only near the
     left edge (no room) does it move to the right, lifted clear of the line. */
  const labelRight = x(m) < PAD.l + 120;

  const onMove = (e: PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    setHover(clampM(((e.clientX - r.left - PAD.l) / iw) * 300));
  };
  const onKey = (e: KeyboardEvent<SVGSVGElement>) => {
    if (e.key === "Escape") return setHover(null);
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    const step = (e.shiftKey ? 25 : 5) * (e.key === "ArrowRight" ? 1 : -1);
    setHover((h) => clampM((h ?? m) + step));
  };

  return (
    <figure className={s.chart}>
      <figcaption className={s.chartHead}>
        <b>How marks turn into rank</b>
        <span>JEE Main, {real ? "current" : "sample"} curve. Rank is on a log scale: each line up means 10× fewer students ahead of you.</span>
      </figcaption>
      <div ref={box} className={s.plot}>
        <svg
          width={w} height={H} className={s.svg} tabIndex={0} role="img" data-chart="marks"
          aria-label={`Expected rank by marks. At your ${m} marks: rank about ${fmt(you.rank)}, ${you.percentile.toFixed(2)} percentile. Use the arrow keys to read other marks.`}
          onPointerMove={onMove} onPointerLeave={() => setHover(null)} onFocus={() => setHover(m)} onBlur={() => setHover(null)} onKeyDown={onKey}
        >
          {Y_TICKS.map(([r, label]) => (
            <g key={r}>
              <line x1={PAD.l} x2={w - PAD.r} y1={y(r)} y2={y(r)} className={s.grid} />
              <text x={PAD.l - 8} y={y(r)} dy="0.32em" textAnchor="end" className={s.tick}>{label}</text>
            </g>
          ))}
          {xTicks.map((t) => <text key={t} x={x(t)} y={H - PAD.b + 18} textAnchor="middle" className={s.tick}>{t}</text>)}
          <path d={area} className={s.area} />
          <path d={line} className={s.line} />

          <line x1={x(m)} x2={x(m)} y1={y(you.rank) + 8} y2={y(candidates)} className={s.drop} />
          <circle cx={x(m)} cy={y(you.rank)} r={6} className={s.youDot} />
          <text x={x(m) + (labelRight ? 10 : -12)} y={y(you.rank) - (labelRight ? 16 : 10)} textAnchor={labelRight ? "start" : "end"} className={s.youLabel}>
            You · {m} marks
          </text>

          {at && (
            <g aria-hidden>
              <line x1={x(at.m)} x2={x(at.m)} y1={PAD.t} y2={y(candidates)} className={s.cross} />
              <circle cx={x(at.m)} cy={y(at.rank)} r={4.5} className={s.crossDot} />
            </g>
          )}
        </svg>
        {at && (
          <div className={s.tip} style={{ left: Math.min(Math.max(x(at.m), 96), w - 96), top: Math.max(y(at.rank) - 12, 4) }} aria-hidden>
            <b>Rank ≈ {fmt(at.rank)}</b>
            <span>{at.m} marks · {at.percentile.toFixed(2)} percentile</span>
          </div>
        )}
      </div>
      <p className={s.axisNote}><span>Marks out of 300 →</span><span>↑ Better rank</span></p>
      <details className={s.tableView}>
        <summary>Show as a table</summary>
        <table>
          <thead><tr><th scope="col">Marks</th><th scope="col">Percentile</th><th scope="col">Expected rank</th></tr></thead>
          <tbody>
            {table.map(([pm]) => {
              const e = est(pm);
              return <tr key={pm}><td>{pm}</td><td>{e.percentile.toFixed(2)}</td><td>{fmt(e.rank)}</td></tr>;
            })}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
