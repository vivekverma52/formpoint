"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Icon, type IconName } from "@/components/ui";
import type { CollegePhoto } from "@/lib/data/college-photos";
import { inr } from "@/lib/format";
import type { Ownership, Stream } from "@/lib/types";
import s from "./TopRanked.module.css";

export interface RankedSlide {
  slug: string;
  rank: number;
  name: string;
  short: string;
  /** "City, State" */
  place: string;
  city: string;
  ownership: Ownership;
  stream: Stream;
  nirf: number;
  established: number;
  logo?: string;
  rating: number;
  feePerYear: number | null;
  averageLpa: number | null;
  photo: CollegePhoto;
}

/** How long each college stays before the next one fades in. */
const HOLD = 3000;

/** Each stream's accent (the same family as the news topic colours) and icon. */
const STREAM: Record<Stream, { color: string; icon: IconName }> = {
  Medical: { color: "#e11d48", icon: "stethoscope" },
  Management: { color: "#059669", icon: "briefcase" },
  Law: { color: "#0d9488", icon: "gavel" },
  Engineering: { color: "#2563eb", icon: "engineering" },
  Commerce: { color: "#d97706", icon: "chart" },
};

/**
 * "Top colleges ranked by FormPoint": a split card. The campus photo stays clear on the left, the college's details sit
 * on a solid panel on the right, and every ranked college is a tab along the bottom (the active one fills up while it
 * shows). Starts when scrolled into view; pauses on hover, keyboard focus, or the pause button; no autoplay with
 * reduced motion. Swipe the photo on touch screens.
 */
export function TopRanked({ slides }: { slides: RankedSlide[] }) {
  const root = useRef<HTMLDivElement>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const [{ at, from }, setPos] = useState<{ at: number; from: number | null }>({ at: 0, from: null });
  const [playing, setPlaying] = useState(true);
  const [seen, setSeen] = useState(false);
  const [hover, setHover] = useState(false);
  const [focused, setFocused] = useState(false);
  const n = slides.length;
  const running = playing && seen && !hover && !focused && n > 1;

  const go = (to: number) => setPos((p) => { const next = (to + n) % n; return next === p.at ? p : { at: next, from: p.at }; });

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) setPlaying(false);
    const io = new IntersectionObserver(([e]) => setSeen(Boolean(e?.isIntersecting)), { threshold: 0.35 });
    if (root.current) io.observe(root.current);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (!running) return;
    const t = window.setTimeout(() => setPos((p) => ({ at: (p.at + 1) % n, from: p.at })), HOLD);
    return () => window.clearTimeout(t);
  }, [running, at, n]);

  if (!n) return null;
  const c = slides[at]!;
  const tone = STREAM[c.stream];
  const third = c.averageLpa !== null
    ? { label: "Average package", value: `₹${c.averageLpa} L`, icon: "briefcase" as IconName }
    : { label: "NIRF rank", value: `#${c.nirf}`, icon: "trophy" as IconName };

  return (
    <div ref={root} className={s.show} role="region" aria-roledescription="carousel" aria-label={`Top ${n} colleges`}
      style={{ "--tone": tone.color, "--hold": `${HOLD}ms` } as CSSProperties}
      onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}
      onFocus={(e) => setFocused(e.target.matches(":focus-visible"))} onBlur={() => setFocused(false)}>
      <div className={s.main}>
        {/* The campus photo: nothing on top of it but the rank and the photo credit. */}
        <div className={s.media}
          onTouchStart={(e) => { const t = e.touches[0]; touch.current = t ? { x: t.clientX, y: t.clientY } : null; }}
          onTouchEnd={(e) => {
            const start = touch.current, end = e.changedTouches[0];
            touch.current = null;
            if (!start || !end) return;
            const dx = end.clientX - start.x;
            if (Math.abs(dx) > 50 && Math.abs(dx) > 1.5 * Math.abs(end.clientY - start.y)) go(dx < 0 ? at + 1 : at - 1);
          }}>
          {slides.map((x, i) => (i === at || i === from) && (
            <div key={x.slug} className={`${s.shot} ${i === at ? (from === null ? "" : s.in) : s.out}`} aria-hidden={i !== at}>
              <Image className={s.photo} src={x.photo.src} alt={i === at ? `${x.name} campus` : ""} fill
                sizes="(max-width: 860px) 100vw, 760px" priority={i === 0} />
            </div>
          ))}
          <span className={s.medal} aria-hidden><small>Rank</small>{c.rank}</span>
          <p className={s.credit}>
            <a href={c.photo.source} target="_blank" rel="noopener noreferrer">Photo: {c.photo.by}</a>,{" "}
            <a href={c.photo.licenseUrl} target="_blank" rel="noopener noreferrer">{c.photo.license}</a>, cropped
          </p>
        </div>

        {/* The details, on a solid panel so they are always easy to read. */}
        <div key={c.slug} className={s.info} aria-live={running ? "off" : "polite"} aria-label={`${at + 1} of ${n}: ${c.name}`}>
          <div className={s.idRow}>
            <span className={s.logo} aria-hidden>
              {c.logo ? <Image src={c.logo} alt="" width={46} height={46} /> : <b>{c.short}</b>}
            </span>
            <div className={s.idText}>
              <span className={s.rankLine}>FormPoint rank <b>#{c.rank}</b> of {n}</span>
              <span className={s.chips}>
                <span className={s.stream}><Icon name={tone.icon} size={12} />{c.stream}</span>
                <span className={s.chip}>{c.ownership}</span>
              </span>
            </div>
          </div>
          <h3 className={s.name}>{c.name}</h3>
          <p className={s.place}><Icon name="pin" size={14} />{c.place}<span aria-hidden>·</span>Est. {c.established}</p>
          <dl className={s.facts}>
            <div><dt><Icon name="star" size={13} />Rating</dt><dd>{c.rating}<small> / 5</small></dd></div>
            <div><dt><Icon name="rupee" size={13} />Fees a year</dt><dd>{c.feePerYear !== null ? inr(c.feePerYear) : "—"}</dd></div>
            <div><dt><Icon name={third.icon} size={13} />{third.label}</dt><dd>{third.value}</dd></div>
          </dl>
          <div className={s.actions}>
            <Link href={`/college/${c.slug}`} className={s.view}>View college<Icon name="arrowRight" size={15} /><span className="sr-only">: {c.name}</span></Link>
            <Link href="/#all-streams" className={s.all}>All colleges</Link>
          </div>
        </div>
      </div>

      {/* Every ranked college at a glance; the active one fills up while it shows. */}
      {n > 1 && (
        <div className={s.tabs}>
          <button type="button" className={s.play} aria-label={playing ? "Pause slides" : "Play slides"} onClick={() => setPlaying((p) => !p)}>
            <Icon name={playing ? "pause" : "play"} size={14} />
          </button>
          <div className={s.tabList}>
            {slides.map((x, i) => (
              <button key={x.slug} type="button" className={s.tab} aria-current={i === at} onClick={() => go(i)}
                style={{ "--tc": STREAM[x.stream].color } as CSSProperties} aria-label={`Show rank ${x.rank}, ${x.name}`}>
                <span className={s.tabRank} aria-hidden>{x.rank}</span>
                <span className={s.tabLogo} aria-hidden>
                  {x.logo ? <Image src={x.logo} alt="" width={26} height={26} /> : <b>{x.short}</b>}
                </span>
                <span className={s.tabText}>
                  <b>{x.name}</b>
                  <small>{x.stream} · {x.city}</small>
                </span>
                <span className={s.tabBar} aria-hidden>
                  <i key={i === at ? `${at}-${running}` : undefined} data-running={i === at && running ? "" : undefined} />
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
