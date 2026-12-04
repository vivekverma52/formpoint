"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";

/**
 * Wrapper that sets data-reveal="wait" until it scrolls into view, then "play" (once).
 * The server renders neither, so content stays visible without JavaScript. CSS decides what moves.
 */
export function RevealOnScroll({ className, layout, children }: { className?: string; layout?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"wait" | "play">();

  useEffect(() => {
    const el = ref.current;
    if (!el || !("IntersectionObserver" in window)) return;
    setState("wait");
    const io = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) return;
      setState("play");
      io.disconnect();
    }, { threshold: 0.15 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return <div ref={ref} className={className} data-layout={layout} data-reveal={state}>{children}</div>;
}
