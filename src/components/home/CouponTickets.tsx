"use client";
import Image from "next/image";
import { useState, type CSSProperties } from "react";
import { ApplyButton } from "@/components/shortlist/Apply";
import type { CouponCollege } from "@/lib/data/sample";
import s from "./CouponTickets.module.css";

/** Stub accent colours, cycled per ticket (violet, green, amber, rose, blue). */
const ACCENTS = ["#7c3aed", "#047857", "#b45309", "#e11d48", "#2563eb"];
const INITIAL = 6;

/**
 * "College forms with coupons" as tickets: a tinted stub (logo + coupon code), a perforated tear line,
 * and a body where the student picks a course. Only courses the coupon covers get the discount.
 */
export function CouponTickets({ colleges }: { colleges: CouponCollege[] }) {
  const [all, setAll] = useState(false);
  const shown = all ? colleges : colleges.slice(0, INITIAL);
  return (
    <>
      <div className={s.grid}>
        {shown.map((c, i) => <Ticket key={c.slug} college={c} accent={ACCENTS[i % ACCENTS.length] ?? "#2563eb"} />)}
      </div>
      {colleges.length > INITIAL && (
        <div className={s.more}>
          <button type="button" className={s.moreBtn} onClick={() => setAll((v) => !v)} aria-expanded={all}>
            {all ? "Show fewer" : `Show all ${colleges.length} colleges`}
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
        <span className={s.logo}><Image src={c.logo} alt={`${c.short} logo`} width={120} height={120} /></span>
        <div>
          <span className={s.label}>Coupon</span>
          <b className={s.code}>{c.code}</b>
        </div>
      </div>
      <div className={s.body}>
        <h3 className={s.name}>{c.name}</h3>
        <span className={s.city}>{c.city}</span>
        <div className={s.chips} role="group" aria-label={`Courses at ${c.short}`}>
          {c.courses.map((k) => (
            <button key={k} type="button" className={s.chip} aria-pressed={k === course} onClick={() => setCourse(k)}>{k}</button>
          ))}
        </div>
        <div className={s.foot}>
          <span className={covered ? s.applies : s.notCovered} aria-live="polite">
            {covered ? `Coupon applies to ${course}` : `Coupon doesn't cover ${course}`}
          </span>
          <ApplyButton targets={[{ slug: c.slug, name: c.name }]} course={course} variant="primary">
            {covered ? "Apply with coupon" : "Apply"}
          </ApplyButton>
        </div>
      </div>
    </article>
  );
}
