"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/ui";
import type { CollegePhoto } from "@/lib/data/college-photos";
import { inr } from "@/lib/format";
import s from "./TopRanked.module.css";

export interface RankedSlide {
  slug: string;
  rank: number;
  name: string;
  short: string;
  place: string;
  logo?: string;
  rating: number;
  feePerYear: number | null;
  averageLpa: number | null;
  photo: CollegePhoto;
}

/** How long each college stays before the next slides in (the slide itself takes 0.8s). */
const HOLD = 5000;

/**
 * "Top colleges ranked by FormPoint": one college fills a wide photo card at a time. The next slides in from the
 * right as the current one leaves to the left. Starts when scrolled into view; pauses on hover, keyboard focus,
 * or the pause button; no autoplay with reduced motion. Swipe on touch screens.
 */
export function TopRanked({ slides }: { slides: RankedSlide[] }) {
  const root = useRef<HTMLDivElement>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const [{ at, from, back }, setPos] = useState<{ at: number; from: number | null; back: boolean }>({ at: 0, from: null, back: false });
  const [playing, setPlaying] = useState(true);
  const [seen, setSeen] = useState(false);
  const [hover, setHover] = useState(false);
  const [focused, setFocused] = useState(false);
  const n = slides.length;
  const running = playing && seen && !hover && !focused && n > 1;

  const go = (to: number, toBack = to < at) =>
    setPos((p) => { const next = (to + n) % n; return next === p.at ? p : { at: next, from: p.at, back: toBack }; });

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) setPlaying(false);
    const io = new IntersectionObserver(([e]) => setSeen(Boolean(e?.isIntersecting)), { threshold: 0.35 });
    if (root.current) io.observe(root.current);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (!running) return;
    const t = window.setTimeout(() => setPos((p) => ({ at: (p.at + 1) % n, from: p.at, back: false })), HOLD);
    return () => window.clearTimeout(t);
  }, [running, at, n]);

  if (!n) return null;
  return (
    <div ref={root} className={s.show} role="region" aria-roledescription="carousel" aria-label={`Top ${n} colleges`}
      onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}
      onFocus={(e) => setFocused(e.target.matches(":focus-visible"))} onBlur={() => setFocused(false)}
      onTouchStart={(e) => { const t = e.touches[0]; touch.current = t ? { x: t.clientX, y: t.clientY } : null; }}
      onTouchEnd={(e) => {
        const start = touch.current, end = e.changedTouches[0];
        touch.current = null;
        if (!start || !end) return;
        const dx = end.clientX - start.x;
        if (Math.abs(dx) > 50 && Math.abs(dx) > 1.5 * Math.abs(end.clientY - start.y)) go(dx < 0 ? at + 1 : at - 1, dx > 0);
      }}>
      <div className={s.stage} aria-live={running ? "off" : "polite"}>
        {slides.map((c, i) => {
          if (i !== at && i !== from) return null;
          const motion = i === at ? (from === null ? "" : back ? s.inLeft : s.inRight) : back ? s.outRight : s.outLeft;
          return (
            <article key={c.slug} className={`${s.slide} ${motion}`} role="group" aria-roledescription="slide"
              aria-label={`${i + 1} of ${n}`} inert={i !== at}>
              <Image className={s.photo} src={c.photo.src} alt={`${c.name} campus`} fill sizes="(max-width: 1240px) 100vw, 1240px" priority={i === 0} />
              <p className={s.credit}>
                <a href={c.photo.source} target="_blank" rel="noopener noreferrer">Photo: {c.photo.by}</a>,{" "}
                <a href={c.photo.licenseUrl} target="_blank" rel="noopener noreferrer">{c.photo.license}</a>, cropped
              </p>
              <div className={s.card}>
                <div className={s.id}>
                  <span className={s.rank}><span className="sr-only">Rank </span>{c.rank}</span>
                  <span className={s.logo} aria-hidden>
                    {c.logo ? <Image src={c.logo} alt="" width={44} height={44} /> : <b>{c.short}</b>}
                  </span>
                </div>
                <h3 className={s.name}>{c.name}</h3>
                <p className={s.place}>{c.place}</p>
                <dl className={s.facts}>
                  <div><dt>Rating</dt><dd>{c.rating} / 5</dd></div>
                  {c.feePerYear !== null && <div><dt>Fees a year</dt><dd>{inr(c.feePerYear)}</dd></div>}
                  {c.averageLpa !== null && <div><dt>Average package</dt><dd>₹{c.averageLpa} lakh</dd></div>}
                </dl>
                <Link href={`/college/${c.slug}`} className={s.view}>View college<span className="sr-only">: {c.name}</span></Link>
              </div>
            </article>
          );
        })}
      </div>

      <div className={s.bar}>
        {n > 1 && (
          <div className={s.nav}>
            <button type="button" className={s.play} aria-label={playing ? "Pause slides" : "Play slides"} onClick={() => setPlaying((p) => !p)}>
              <Icon name={playing ? "pause" : "play"} size={14} />
            </button>
            {slides.map((c, i) => (
              <button key={c.slug} type="button" className={s.dot} aria-label={`Show ${c.name}`} aria-current={i === at}
                data-running={i === at && running ? "" : undefined} onClick={() => go(i)} style={{ "--hold": `${HOLD}ms` } as React.CSSProperties}>
                <span key={i === at ? at : undefined} />
              </button>
            ))}
          </div>
        )}
        <Link href="/#all-streams" className={s.all}>View all</Link>
      </div>
    </div>
  );
}
