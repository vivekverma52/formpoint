"use client";
import { useEffect, useRef } from "react";
import { cx } from "@/lib/cx";
import s from "./BrandLoader.module.css";

/**
 * Wait that blurs the page and blocks clicks: the FormPoint mark inside a turning ring. `label` is read out by screen readers, not shown.
 * `delayed` keeps it invisible for a moment, so a quick answer (such as a form error) doesn't make the screen flash.
 */
export function BrandLoader({ label, delayed = false }: { label: string; delayed?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  // A popover sits above everything, including an open <dialog> such as the header's sign-in popup.
  useEffect(() => {
    try { ref.current?.showPopover?.(); } catch { /* unsupported: still covers the page through z-index */ }
  }, []);
  return (
    <div ref={ref} popover="manual" className={cx(s.screen, delayed && s.delayed)} role="status">
      <div className={s.loader} aria-hidden>
        <span className={s.ring} />
        <svg viewBox="0 0 32 32" className={s.mark}>
          <path fillRule="evenodd" d="M6.5 3H17a8.5 8.5 0 0 1 0 17h-6v7a2 2 0 0 1-2 2H6.5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm4.5 6v5.5h5.5a2.75 2.75 0 0 0 0-5.5Z" />
          <rect x="9" y="9.75" width="7" height="4" rx="2" className={s.blue} />
          <circle cx="24.5" cy="26" r="3.5" className={s.blue} />
        </svg>
      </div>
      <span className="sr-only">{label}</span>
    </div>
  );
}
