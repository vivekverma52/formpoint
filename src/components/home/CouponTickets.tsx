"use client";
import Image from "next/image";
import { useRef, useState, type CSSProperties } from "react";
import { Icon } from "@/components/ui";
import { ApplyButton } from "@/components/shortlist/Apply";
import type { CouponCollege } from "@/lib/data/sample";
import s from "./CouponTickets.module.css";

/** Stub accent colours, cycled per ticket (violet, green, amber, rose, blue). */
const ACCENTS = ["#7c3aed", "#047857", "#b45309", "#e11d48", "#2563eb"];
const INITIAL = 6;

/**
 * "College forms with coupons" as tickets: a tinted stub (logo), a perforated tear line,
 * and a body where the student picks a course. Only courses the coupon covers get the discount.
 */
export function CouponTickets({ colleges }: { colleges: CouponCollege[] }) {
  const [all, setAll] = useState(false);
  const gridRef = useRef<HTMLDivElement>(null);
  const shown = all ? colleges : colleges.slice(0, INITIAL);

  function toggle() {
    if (!all) return setAll(true);
    setAll(false);
    // "View less" shrinks the list and would leave the reader far below it, so bring the coupon
    // section (banner + first tickets) back into view, just under the sticky header.
    requestAnimationFrame(() => {
      const grid = gridRef.current;
      if (!grid) return;
      const target = grid.closest("section") ?? grid;
      const header = document.querySelector("header")?.getBoundingClientRect().height ?? 0;
      const top = target.getBoundingClientRect().top + window.scrollY - header;
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      window.scrollTo({ top: Math.max(0, top), behavior: reduce ? "auto" : "smooth" });
    });
  }

  return (
    <>
      <div ref={gridRef} className={s.grid}>
        {shown.map((c, i) => <Ticket key={c.slug} college={c} accent={ACCENTS[i % ACCENTS.length] ?? "#2563eb"} />)}
      </div>
      {colleges.length > INITIAL && (
        <div className={s.more}>
          <button type="button" className={s.moreBtn} onClick={toggle} aria-expanded={all}>
            {all ? "View less" : "View all"}
            <Icon name="chevronDown" size={16} />
          </button>
        </div>
      )}
    </>
  );
}

function Ticket({ college: c, accent }: { college: CouponCollege; accent: string }) {
  const [course, setCourse] = useState<string>(c.couponCourses[0] ?? c.courses[0] ?? "");
  const covered = c.couponCourses.includes(course);
  return (
    <article className={s.ticket} style={{ "--_a": accent } as CSSProperties}>
      <div className={s.stub}>
        <span className={s.logo}><Image src={c.logo} alt={`${c.short} logo`} width={176} height={176} /></span>
        <span className={s.city}><Icon name="pin" size={12} />{c.city}</span>
      </div>
      <div className={s.body}>
        <h3 className={s.name}>{c.name}</h3>
        <div className={s.chips} role="group" aria-label={`Courses at ${c.short}`}>
          {c.courses.map((k) => (
            <button key={k} type="button" className={s.chip} aria-pressed={k === course} onClick={() => setCourse(k)}>{k}</button>
          ))}
        </div>
        <div className={s.foot}>
          <ApplyButton targets={[{ slug: c.slug, name: c.name }]} course={course} variant="primary" size="sm">
            {covered ? "Apply with coupon" : "Apply"}
          </ApplyButton>
          {/* The button already says when the coupon applies, so only the exception is shown. */}
          <span className={covered ? "sr-only" : s.notCovered} aria-live="polite">
            {covered ? `Coupon applies to ${course}` : `No coupon for ${course}`}
          </span>
        </div>
      </div>
    </article>
  );
}
