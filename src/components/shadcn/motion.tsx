"use client";
import { animate, motion, useInView, useMotionValue, useReducedMotion, useTransform, type HTMLMotionProps } from "motion/react";
import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

const ease = [0.22, 1, 0.36, 1] as const;

/** Fades and lifts its content in on mount. */
export function FadeIn({ delay = 0, y = 12, className, ...props }: HTMLMotionProps<"div"> & { delay?: number; y?: number }) {
  const reduce = useReducedMotion();
  return (
    <motion.div className={className} initial={reduce ? false : { opacity: 0, y }} animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease, delay }} {...props} />
  );
}

/** Children marked <StaggerItem> appear one after another. */
export function Stagger({ className, gap = 0.06, delay = 0, ...props }: HTMLMotionProps<"div"> & { gap?: number; delay?: number }) {
  const reduce = useReducedMotion();
  return (
    <motion.div className={className} initial={reduce ? false : "hidden"} animate="show"
      variants={{ hidden: {}, show: { transition: { staggerChildren: gap, delayChildren: delay } } }} {...props} />
  );
}

export const itemVariants = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0, transition: { duration: 0.42, ease } },
};

export function StaggerItem({ className, ...props }: HTMLMotionProps<"div">) {
  return <motion.div className={className} variants={itemVariants} {...props} />;
}

/** Same as StaggerItem but renders an <li>. */
export function StaggerLi({ className, ...props }: HTMLMotionProps<"li">) {
  return <motion.li className={className} variants={itemVariants} {...props} />;
}

/** Counts up from 0 to `value` once it scrolls into view. */
export function CountUp({ value, className, duration = 1.1 }: { value: number; className?: string; duration?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const reduce = useReducedMotion();
  const mv = useMotionValue(reduce ? value : 0);
  const text = useTransform(mv, (v) => Math.round(v).toLocaleString("en-IN"));
  useEffect(() => {
    if (!inView || reduce) { mv.set(value); return; }
    const c = animate(mv, value, { duration, ease });
    return () => c.stop();
  }, [inView, value, reduce, duration, mv]);
  return <motion.span ref={ref} className={cn("tabular-nums", className)}>{text}</motion.span>;
}

/** Circular progress ring; the arc sweeps in on mount. */
export function Ring({ value, size = 120, stroke = 10, className, children, label = "Progress" }: { value: number; size?: number; stroke?: number; className?: string; children?: React.ReactNode; label?: string }) {
  const reduce = useReducedMotion();
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(100, value));
  const id = `ring-${size}-${stroke}`;
  return (
    <div className={cn("relative grid shrink-0 place-items-center", className)} style={{ width: size, height: size }}
      role="progressbar" aria-valuenow={v} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden>
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#2563eb" /><stop offset="55%" stopColor="#7c3aed" /><stop offset="100%" stopColor="#ff7a45" />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--line)" strokeWidth={stroke} />
        <motion.circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={`url(#${id})`} strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={c} initial={{ strokeDashoffset: reduce ? c * (1 - v / 100) : c }} animate={{ strokeDashoffset: c * (1 - v / 100) }}
          transition={{ duration: 1.2, ease, delay: 0.15 }} />
      </svg>
      <div className="absolute inset-0 grid place-items-center">{children}</div>
    </div>
  );
}
