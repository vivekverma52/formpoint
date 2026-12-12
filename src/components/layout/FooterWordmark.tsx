"use client";
import { useEffect, useRef } from "react";
import s from "./Footer.module.css";

/** "FormPoint" in parts: the capitals (F, P) are scaled down to the lowercase height, so every letter starts on one line. */
const PARTS: readonly (readonly [text: string, cap: boolean])[] = [["F", true], ["orm", false], ["P", true], ["oint", false]];
const STRETCH: Record<number, CanvasFontStretch> = {
  50: "ultra-condensed", 62.5: "extra-condensed", 75: "condensed", 87.5: "semi-condensed", 100: "normal",
};
/** Letters without ascenders: their top is the flat line the word is cut along (round ones overshoot, so measure them all). */
const SHORT = "ormon";
/** Share of the letters' height that shows: the footer ends partway down the word, which fades out at the cut. */
const SHOW = 0.68;

/**
 * Decorative striped wordmark, edge to edge: the ink of the "F" starts exactly at the left edge and the ink
 * of the "t" ends exactly at the right edge, whatever font it ends up in (Archivo extra-condensed, or a fallback
 * before it loads). The top is cut flat along the short letters (the t's top and the i's dot are clipped by .mark).
 * Measures glyph ink bounds with canvas and refits on resize and zoom.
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
      // Canvas only takes font-stretch keywords: map the CSS percentage (e.g. 62.5% → extra-condensed).
      const stretch = STRETCH[parseFloat(cs.fontStretch)] ?? "normal";
      const setFont = (px: number) => {
        ctx.font = `${cs.fontWeight} ${stretch} ${px}px ${cs.fontFamily}`;
        if ("fontStretch" in ctx) ctx.fontStretch = stretch;
      };

      setFont(base);
      const metrics = ctx.measureText(SHORT);
      const shortTop = metrics.actualBoundingBoxAscent; // above the baseline
      const capTop = ctx.measureText("FP").actualBoundingBoxAscent;
      if (!shortTop || !capTop) return;
      const capScale = shortTop / capTop; // the capitals' tops land exactly on the flat line

      // Ink box, part by part (a left bearing is -actualBoundingBoxLeft). CSS letter-spacing (negative, in em of
      // the whole word, inherited by the capitals) is added after every character, inside a part and after it.
      const tracking = (parseFloat(cs.letterSpacing) || 0) / parseFloat(cs.fontSize) * base; // per character
      let x = 0, inkLeft = Infinity, inkRight = -Infinity;
      for (const [text, cap] of PARTS) {
        setFont(cap ? base * capScale : base);
        const m = ctx.measureText(text);
        inkLeft = Math.min(inkLeft, x - m.actualBoundingBoxLeft);
        inkRight = Math.max(inkRight, x + m.actualBoundingBoxRight + (text.length - 1) * tracking);
        x += m.width + text.length * tracking;
      }
      const inkWidth = inkRight - inkLeft;
      if (!(inkWidth > 0)) return;
      const scale = width / inkWidth;
      el.style.fontSize = `${base * scale}px`;
      el.style.textIndent = `${-inkLeft * scale}px`;
      el.style.setProperty("--cap", String(capScale));

      // Show the top SHOW share of the short letters: pull the text up so their top sits on .mark's top edge
      // (which clips what is above it), and end the box SHOW of the way down to the baseline. Baseline
      // position follows the CSS line model. --cut / --crop make the fade run over just the visible part.
      const lineHeight = parseFloat(cs.lineHeight) / parseFloat(cs.fontSize); // unitless ratio, e.g. .9
      const ascent = metrics.fontBoundingBoxAscent, descent = metrics.fontBoundingBoxDescent;
      const baseline = (lineHeight * base - (ascent + descent)) / 2 + ascent; // from the line box top
      const cut = Math.max(0, baseline - shortTop) * scale;
      const crop = (Math.max(0, lineHeight * base - baseline) + shortTop * (1 - SHOW)) * scale;
      el.style.marginTop = `${-cut}px`;
      el.style.marginBottom = `${-crop}px`;
      el.style.setProperty("--cut", `${cut}px`);
      el.style.setProperty("--crop", `${crop}px`);
      setStripe();
    };

    // Every stripe the same thickness on any screen: with display scaling (e.g. 125%) a 1px CSS line is 1.25
    // screen pixels, so lines alternate thin/thick. Size stripes in whole screen pixels instead (the browser
    // already snaps the box to a pixel row, so they start on one).
    const setStripe = () => {
      const dpr = window.devicePixelRatio || 1;
      el.style.setProperty("--stripe", `${Math.max(1, Math.round(dpr)) / dpr}px`);
    };

    fit();
    document.fonts?.ready.then(fit);
    // The wordmark font isn't preloaded: refit once it arrives (canvas measured the fallback until then).
    document.fonts?.addEventListener("loadingdone", fit);
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    // Browser zoom changes the pixel ratio (and fires resize).
    window.addEventListener("resize", fit);
    return () => { ro.disconnect(); window.removeEventListener("resize", fit); document.fonts?.removeEventListener("loadingdone", fit); };
  }, []);

  return (
    <div ref={ref} className={s.wordmark} aria-hidden="true">
      {PARTS.map(([text, cap]) => (cap ? <span key={text} className={s.cap}>{text}</span> : text))}
    </div>
  );
}
