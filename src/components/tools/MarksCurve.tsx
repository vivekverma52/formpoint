"use client";
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { rankEstimate, steepFrom } from "@/lib/predictor";
import s from "./Predictor.module.css";

const PAD = { t: 16, r: 18, b: 28, l: 42 };
const fmt = (n: number) => n.toLocaleString("en-IN");
const Y_TICKS: [number, string][] = [[1, "1"], [10, "10"], [100, "100"], [1e3, "1K"], [1e4, "10K"], [1e5, "1L"], [1e6, "10L"]];
/** Round marks ticks for any full-marks value (300, 360, 720, 198…), about `n` of them. */
function marksTicks(max: number, n: number): number[] {
  const raw = max / n;
  const step = [5, 10, 20, 25, 30, 40, 50, 60, 100, 120, 150, 200, 250].find((s) => s >= raw) ?? raw;
  const ticks: number[] = [];
  for (let t = 0; t <= max; t += step) ticks.push(t);
  if (max - ticks[ticks.length - 1]! > step * 0.4) ticks.push(max);
  return ticks;
}

/**
 * Marks → expected rank for one exam, one series (no legend). Rank sits on a log scale with rank 1 at the top, so the
 * line rises with marks and the steep part (above ~150 marks, thousands of ranks per mark) is visible; on a linear
 * percentile axis it flattens into the top edge. The line is drawn in the brand gradient, the area is filled up to
 * your marks, and the steep zone is shaded. The plot fills whatever height its card is given (it stretches to the
 * marks panel beside it). Hover, or focus + arrow keys, moves a crosshair; the table view carries every curve point.
 */
export function MarksCurve({ exam, marks, max, curve, candidates, real = false }: {
  exam: string;
  marks: number;
  /** Full marks. */
  max: number;
  /** Marks→percentile points, best marks first (from the CMS when set, else the sample curve). */
  curve: [number, number][];
  candidates: number;
  /** True when the curve comes from the CMS rather than the built-in sample. */
  real?: boolean;
}) {
  const est = (mk: number) => rankEstimate(mk, curve, candidates, max);
  const clampM = (v: number) => Math.max(0, Math.min(max, Math.round(v)));
  /** Rank at 150 points across the marks range, from the same estimate the result tiles use. */
  const samples = useMemo(
    () => Array.from({ length: 151 }, (_, i) => { const mk = (i / 150) * max; return [mk, rankEstimate(mk, curve, candidates, max).rank] as const; }),
    [curve, candidates, max],
  );
  const steep = useMemo(() => steepFrom(curve, max), [curve, max]);
  const logMax = Math.log10(Math.max(10, candidates));
  /** The curve's own points, best marks first, for the table view. */
  const table = useMemo(() => [...curve].sort((a, b) => b[0] - a[0]), [curve]);
  const box = useRef<HTMLDivElement>(null);
  const [{ w, h: H }, setSize] = useState({ w: 560, h: 280 });
  const [hover, setHover] = useState<number | null>(null);
  const gid = useId().replace(/:/g, "");

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => e && setSize({ w: Math.max(260, Math.round(e.contentRect.width)), h: Math.max(200, Math.round(e.contentRect.height)) }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const iw = w - PAD.l - PAD.r, ih = H - PAD.t - PAD.b;
  const x = (m: number) => PAD.l + (m / max) * iw;
  const y = (rank: number) => PAD.t + (Math.log10(Math.max(1, rank)) / logMax) * ih;
  const line = samples.map(([m, r], i) => `${i ? "L" : "M"}${x(m).toFixed(1)},${y(r).toFixed(1)}`).join("");
  const area = `${line}L${x(max)},${y(candidates)}L${x(0)},${y(candidates)}Z`;
  const xTicks = marksTicks(max, w < 420 ? 3 : 6);
  const yTicks = Y_TICKS.filter(([r]) => r <= candidates);

  const m = clampM(marks);
  const you = est(m);
  const at = hover === null ? null : { m: hover, ...est(hover) };
  /* The line climbs to the right of the dot, so the label sits up-left where the plot is empty; only near the
     left edge (no room) does it move to the right, lifted clear of the line. */
  const youText = `You · ${m} marks`;
  const pillW = youText.length * 6.9 + 22, pillH = 24;
  const labelRight = x(m) - 12 - pillW < PAD.l;
  const pillX = labelRight ? x(m) + 12 : x(m) - 12 - pillW;
  const pillY = Math.max(2, y(you.rank) - (labelRight ? 34 : 30));
  const bottom = y(candidates);

  const onMove = (e: PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    setHover(clampM(((e.clientX - r.left - PAD.l) / iw) * max));
  };
  const onKey = (e: KeyboardEvent<SVGSVGElement>) => {
    if (e.key === "Escape") return setHover(null);
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    const step = Math.max(1, Math.round(max / (e.shiftKey ? 12 : 60))) * (e.key === "ArrowRight" ? 1 : -1);
    setHover((h) => clampM((h ?? m) + step));
  };

  return (
    <figure className={s.chart}>
      <figcaption className={s.chartHead}>
        <b>How marks turn into rank</b>
        <span>{exam}, {real ? "current" : "sample"} curve · each line up means 10× fewer students ahead of you</span>
      </figcaption>
      <div ref={box} className={s.plot}>
        <svg
          width={w} height={H} className={s.svg} tabIndex={0} role="img" data-chart="marks"
          aria-label={`${exam}: expected rank by marks. At your ${m} marks: rank about ${fmt(you.rank)}, ${you.percentile.toFixed(2)} percentile. Use the arrow keys to read other marks.`}
          onPointerMove={onMove} onPointerLeave={() => setHover(null)} onFocus={() => setHover(m)} onBlur={() => setHover(null)} onKeyDown={onKey}
        >
          <defs>
            <linearGradient id={`${gid}-line`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" className={s.stopA} /><stop offset="62%" className={s.stopB} /><stop offset="100%" className={s.stopC} />
            </linearGradient>
            <linearGradient id={`${gid}-fill`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" className={s.fillTop} /><stop offset="100%" className={s.fillEnd} />
            </linearGradient>
            <clipPath id={`${gid}-you`}><rect x={0} y={0} width={x(m)} height={H} /></clipPath>
            <filter id={`${gid}-glow`} x="-5%" y="-20%" width="110%" height="140%">
              <feDropShadow dx="0" dy="4" stdDeviation="4" floodColor="#4f46e5" floodOpacity=".3" />
            </filter>
          </defs>

          {/* steep zone */}
          <rect x={x(steep)} y={PAD.t} width={x(max) - x(steep)} height={bottom - PAD.t} rx={10} className={s.steep} />
          {w >= 420 && x(max) - x(steep) > 120 && (
            <text x={x(steep) + 10} y={PAD.t + 18} className={s.steepLabel}>{x(max) - x(steep) > 260 ? "Steep zone · each mark moves you up fast" : "Steep zone"}</text>
          )}

          {yTicks.map(([r, label]) => (
            <g key={r}>
              <line x1={PAD.l} x2={w - PAD.r} y1={y(r)} y2={y(r)} className={s.grid} />
              <text x={PAD.l - 8} y={y(r)} dy="0.32em" textAnchor="end" className={s.tick}>{label}</text>
            </g>
          ))}
          {xTicks.map((t) => <text key={t} x={x(t)} y={H - PAD.b + 18} textAnchor="middle" className={s.tick}>{t}</text>)}

          <path d={area} fill={`url(#${gid}-fill)`} clipPath={`url(#${gid}-you)`} />
          <path d={line} className={s.line} stroke={`url(#${gid}-line)`} filter={`url(#${gid}-glow)`} />

          <line x1={PAD.l} x2={x(m)} y1={y(you.rank)} y2={y(you.rank)} className={s.guide} />
          <line x1={x(m)} x2={x(m)} y1={y(you.rank)} y2={bottom} className={s.guide} />
          <circle cx={x(m)} cy={y(you.rank)} r={13} className={s.youHalo} />
          <circle cx={x(m)} cy={y(you.rank)} r={6.5} className={s.youDot} />
          <g className={s.youPill} aria-hidden>
            <rect x={pillX} y={pillY} width={pillW} height={pillH} rx={pillH / 2} />
            <text x={pillX + pillW / 2} y={pillY + pillH / 2} dy="0.34em" textAnchor="middle">{youText}</text>
          </g>

          {at && (
            <g aria-hidden>
              <line x1={x(at.m)} x2={x(at.m)} y1={PAD.t} y2={bottom} className={s.cross} />
              <circle cx={x(at.m)} cy={y(at.rank)} r={5} className={s.crossDot} />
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
      <div className={s.chartFoot}>
        <span>Marks out of {max} → · ↑ Better rank</span>
        <details className={s.tableView}>
          <summary>Show as a table</summary>
          <div className={s.tablePop}><table>
            <thead><tr><th scope="col">Marks</th><th scope="col">Percentile</th><th scope="col">Expected rank</th></tr></thead>
            <tbody>
              {table.map(([pm]) => {
                const e = est(pm);
                return <tr key={pm}><td>{pm}</td><td>{e.percentile.toFixed(2)}</td><td>{fmt(e.rank)}</td></tr>;
              })}
            </tbody>
          </table></div>
        </details>
      </div>
    </figure>
  );
}
