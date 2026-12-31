"use client";
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from "react";
import s from "./HubBanner.module.css";

/** Brand trio used for the step dots, the title highlight and the border ring. */
const TONES = ["#2563eb", "#7c3aed", "#ff7a45"] as const;

export interface HubBannerProps {
  /** Section id: the title gets `${id}-title` so the Section's aria-labelledby resolves. */
  id: string;
  title: string;
  /** Small badge above the title. `live` adds a pulsing dot. */
  eyebrow?: { label: string; live?: boolean };
  /** Short phrases shown as linked step chips, e.g. ["Predict", "Compare", "Apply"]. */
  steps?: string[];
  text?: string;
  children?: ReactNode;
  /** "plain": no card or glow; the badge, the title, then the steps and the line of text when given. */
  variant?: "card" | "plain";
}

/**
 * End-to-end heading card: animated gradient ring, drifting glow, a spotlight that follows the
 * pointer, a badge above a gradient-last-word title, then step chips and a line of text. Content renders on the server and is
 * visible without JavaScript; motion is dropped under prefers-reduced-motion.
 */
export function HubBanner({ id, title, eyebrow, steps, text, children, variant = "card" }: HubBannerProps) {
  const ref = useRef<HTMLElement>(null);
  const frame = useRef(0);
  const [reveal, setReveal] = useState<"wait" | "play">();

  // Stagger the content in the first time the card scrolls into view.
  useEffect(() => {
    const el = ref.current;
    if (!el || !("IntersectionObserver" in window)) return;
    const box = el.getBoundingClientRect();
    if (box.top < window.innerHeight && box.bottom > 0) return; // already on screen: no flash
    setReveal("wait");
    const io = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) return;
      setReveal("play");
      io.disconnect();
    }, { threshold: 0.3 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const onMove = (e: PointerEvent<HTMLElement>) => {
    if (e.pointerType === "touch") return;
    const el = e.currentTarget;
    const { clientX, clientY } = e;
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      const r = el.getBoundingClientRect();
      el.style.setProperty("--mx", `${clientX - r.left}px`);
      el.style.setProperty("--my", `${clientY - r.top}px`);
    });
  };

  const cut = title.lastIndexOf(" ");
  const head = cut > 0 ? title.slice(0, cut + 1) : "";
  const tail = cut > 0 ? title.slice(cut + 1) : title;

  const stepList = steps && steps.length > 0 && (
    <ol className={s.steps}>
      {steps.map((step, i) => (
        <li key={step} style={{ "--c": TONES[i % TONES.length], "--p": TONES[(i + TONES.length - 1) % TONES.length] } as CSSProperties}>
          <span className={s.step}>{step}</span>
        </li>
      ))}
    </ol>
  );

  if (variant === "plain") {
    return (
      <header className={s.plain}>
        {eyebrow && (
          <span className={s.plainEyebrow} data-live={eyebrow.live ? "" : undefined}>
            <span className={s.eyeDot} aria-hidden />
            {eyebrow.label}
          </span>
        )}
        <h2 id={`${id}-title`} className={`${s.title} ${s.plainTitle}`}>{head}<em>{tail}</em></h2>
        {stepList}
        {text && <p className={s.plainText}>{text}</p>}
        {children}
        {/* The thread closes every heading: a glowing gradient line under everything above. */}
        <span className={s.thread} aria-hidden><i /></span>
      </header>
    );
  }

  return (
    <header ref={ref} className={s.hub} data-reveal={reveal} onPointerMove={onMove}>
      <span className={s.glow} aria-hidden />
      <span className={s.tex} aria-hidden />

      {/* Badge on its own line, close above the title. */}
      <div className={s.head}>
        {eyebrow && (
          <span className={s.eyebrow} data-live={eyebrow.live ? "" : undefined}>
            <span className={s.eyeDot} aria-hidden />
            {eyebrow.label}
          </span>
        )}
        <h2 id={`${id}-title`} className={s.title}>
          {head}<em>{tail}</em>
        </h2>
      </div>

      {stepList}

      {text && <p className={s.text}>{text}</p>}
      {children}
    </header>
  );
}
