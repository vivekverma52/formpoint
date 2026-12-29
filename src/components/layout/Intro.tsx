"use client";
import { useEffect, useState, type CSSProperties } from "react";
import s from "./Intro.module.css";

/**
 * Runs in <head> before first paint, so the overlay never flashes when it's skipped. The intro plays once per
 * browser visit: the first page load sets a session cookie (no expiry, so it lasts until the browser closes and is
 * shared by every tab); every later load, refresh, sign-in redirect or new tab in that visit skips it.
 * Reduced-motion users never see it, nor do the extension's sign-in window and
 * Google's return page, where it would only be in the way.
 */
export const INTRO_COOKIE = "fp_intro";
export const introInitScript = `(function(){try{var h=document.documentElement;if(/^\\/(connect-extension|login\\/google)$/.test(location.pathname)||matchMedia("(prefers-reduced-motion: reduce)").matches||/(?:^|; )${INTRO_COOKIE}=1/.test(document.cookie)){h.classList.add("no-intro")}else{document.cookie="${INTRO_COOKIE}=1; path=/; SameSite=Lax"}}catch(e){}})()`;

/**
 * Logo intro shown on the first page of a visit (see introInitScript): the P, blue bar and point fly in spinning and snap together,
 * then the mark slides left and "FormPoint." is typed out slowly, letter by letter, and the overlay fades to the page.
 * Pure CSS animation; this component only removes the overlay when it finishes.
 */
const typedName = (
  <>
    {[..."FormPoint"].map((ch, i) => <span key={i} className={s.letter} style={{ "--i": i } as CSSProperties}>{ch}</span>)}
    <i className={`${s.letter} ${s.dot}`} style={{ "--i": 9 } as CSSProperties} />
  </>
);

export function Intro() {
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (document.documentElement.classList.contains("no-intro")) { setDone(true); return; }
    const t = window.setTimeout(() => setDone(true), 3950);
    return () => window.clearTimeout(t);
  }, []);

  if (done) return null;
  return (
    <div className={s.intro} aria-hidden onClick={() => setDone(true)}>
      <div className={s.lockup}>
        <svg viewBox="0 0 32 32" className={s.mark}>
          <path
            className={s.p}
            fillRule="evenodd"
            d="M6.5 3H17a8.5 8.5 0 0 1 0 17h-6v7a2 2 0 0 1-2 2H6.5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm4.5 6v5.5h5.5a2.75 2.75 0 0 0 0-5.5Z"
          />
          <rect x="9" y="9.75" width="7" height="4" rx="2" className={s.bar} />
          <circle cx="24.5" cy="26" r="3.5" className={s.point} />
        </svg>
        <span className={s.word} aria-label="FormPoint">
          <span className={s.wordIn}>
            {/* Invisible copy built from the same pieces reserves the exact final width (letters and dot),
                so the mark doesn't drift while typing and nothing gets clipped at the end. */}
            <span className={s.ghost}>{typedName}</span>
            <span className={s.typed}>{typedName}</span>
          </span>
        </span>
      </div>
    </div>
  );
}
