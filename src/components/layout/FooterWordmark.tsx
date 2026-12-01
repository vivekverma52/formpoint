"use client";
import { useEffect, useRef } from "react";
import s from "./Footer.module.css";

const WORD = "FormPoint";

/**
 * Decorative striped wordmark sized so the ink of the "F" starts exactly at the left edge
 * and the ink of the "t" ends exactly at the right edge, whatever font the OS resolves
 * (Helvetica Neue on Mac, Arial on Windows). Measures glyph ink bounds with canvas and refits on resize.
 */
export function FooterWordmark() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ctx = document.createElement("canvas").getContext("2d");
    if (!ctx) return;

    const fit = () => {
      const width = el.clientWidth;
      if (!width) return;
      const cs = getComputedStyle(el);
      const base = 100;
      ctx.font = `${cs.fontWeight} ${base}px ${cs.fontFamily}`;
      const m = ctx.measureText(WORD);
      // Ink box relative to the text origin: left bearing is -actualBoundingBoxLeft.
      const inkLeft = -m.actualBoundingBoxLeft;
      const inkWidth = m.actualBoundingBoxRight + m.actualBoundingBoxLeft;
      if (!inkWidth) return;
      const scale = width / inkWidth;
      el.style.fontSize = `${base * scale}px`;
      el.style.textIndent = `${-inkLeft * scale}px`;
    };

    fit();
    document.fonts?.ready.then(fit);
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return <div ref={ref} className={s.wordmark} aria-hidden="true">{WORD}</div>;
}
