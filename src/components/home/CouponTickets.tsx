"use client";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Button, Icon } from "@/components/ui";
import { useApply } from "@/components/shortlist/Apply";
import type { CouponCollege } from "@/lib/data/sample";
import s from "./CouponTickets.module.css";

/** Same shape as lib/directory.ts's directoryCollegeHref -- duplicated here because that module is server-only and this component is a client component. */
export const directoryHref = (id: string, slug: string) => `/directory/${encodeURIComponent(id)}${slug ? `/${encodeURIComponent(slug)}` : ""}`;

/** Stub accent colours, cycled per ticket (violet, green, amber, rose, blue). */
export const ACCENTS = ["#7c3aed", "#047857", "#b45309", "#e11d48", "#2563eb"];
const INITIAL = 6;

/** Added to the home address while someone signs in with Google, so the application opens when they come back. */
const RESUME = { college: "apply", course: "applyCourse" } as const;

/**
 * Applying needs an account. Signed in: straight to the application (the form, or for a real coupon the college's
 * own registration page). Signed out: sign in first, then on to the same college and course.
 */
export function useApplyToCollege() {
  const { open, requireSignIn } = useApply();
  const router = useRouter();
  return (c: CouponCollege, course: string) => {
    const page = c.id ? directoryHref(c.id, c.slug) : null;
    return requireSignIn(
      // Back to the same page (home's coupon section, or /coupons) with the application ready to reopen.
      { reason: `Sign in to apply to ${c.name}.`, returnTo: page ?? `${window.location.pathname}?${new URLSearchParams({ [RESUME.college]: c.slug, [RESUME.course]: course })}${window.location.pathname === "/" ? "#courses" : ""}` },
      (contact) => (page ? router.push(page) : open([{ slug: c.slug, name: c.name }], course, contact)),
    );
  };
}

/** Back from Google sign-in: open the application they were starting, and tidy the address so a refresh doesn't. */
export function useResumeApply(colleges: CouponCollege[]) {
  const apply = useApplyToCollege();
  const resume = useRef(apply);
  resume.current = apply;
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const college = colleges.find((c) => c.slug === q.get(RESUME.college));
    const course = q.get(RESUME.course);
    if (!q.has(RESUME.college)) return;
    q.delete(RESUME.college); q.delete(RESUME.course);
    window.history.replaceState(null, "", `${window.location.pathname}${q.toString() ? `?${q}` : ""}${window.location.hash}`);
    if (college) void resume.current(college, college.courses.find((k) => k === course) ?? college.couponCourses[0] ?? college.courses[0] ?? "");
  }, [colleges]);
}

/**
 * "College forms with coupons" as tickets: a tinted stub (logo), a perforated tear line,
 * and a body where the student picks a course. Only courses the coupon covers get the discount.
 * Home shows the first six; the rest are on /coupons, with search and filters.
 */
export function CouponTickets({ colleges }: { colleges: CouponCollege[] }) {
  useResumeApply(colleges);
  const shown = colleges.slice(0, INITIAL);
  return (
    <>
      <div className={s.grid}>
        {shown.map((c, i) => <Ticket key={c.slug} college={c} accent={ACCENTS[i % ACCENTS.length] ?? "#2563eb"} />)}
      </div>
      {colleges.length > INITIAL && (
        <div className={s.more}>
          <p className={s.moreNote}>Showing <b>{shown.length}</b> of <b>{colleges.length}</b> colleges with coupons</p>
          <Link href="/coupons" className={s.moreBtn}>
            View all coupons
            <span className={s.moreArrow} aria-hidden><Icon name="arrowRight" size={14} /></span>
          </Link>
        </div>
      )}
    </>
  );
}

/**
 * One ticket. `detailed` (the /coupons page) adds how many courses the coupon covers, marks those courses, shows the
 * discount when the coupon has one, and a link to the college page; `course` preselects a course (the page's filter).
 */
export function Ticket({ college: c, accent, detailed = false, course: preset }: { college: CouponCollege; accent: string; detailed?: boolean; course?: string }) {
  const [course, setCourse] = useState<string>((preset && c.courses.includes(preset) ? preset : null) ?? c.couponCourses[0] ?? c.courses[0] ?? "");
  useEffect(() => { if (preset && c.courses.includes(preset)) setCourse(preset); }, [preset, c.courses]);
  const discount = covered(c, course) ? c.discounts?.[course] : undefined;
  const isCovered = covered(c, course);
  const apply = useApplyToCollege();
  const [checking, setChecking] = useState(false);
  const onApply = async () => { setChecking(true); await apply(c, course); setChecking(false); };
  return (
    <article className={s.ticket} style={{ "--_a": accent } as CSSProperties}>
      <div className={s.stub}>
        <span className={s.logo}><Image src={c.logo} alt={`${c.short} logo`} width={176} height={176} /></span>
        <span className={s.city}><Icon name="pin" size={12} />{c.city}</span>
      </div>
      <div className={s.body}>
        <h3 className={s.name}>{c.name}</h3>
        {detailed && (
          <p className={s.cover}>
            <Icon name="ticket" size={13} />
            {c.couponCourses.length === c.courses.length ? "Coupon on every course" : `Coupon on ${c.couponCourses.length} of ${c.courses.length} courses`}
          </p>
        )}
        <div className={s.chips} role="group" aria-label={`Courses at ${c.short}`}>
          {c.courses.map((k) => (
            <button key={k} type="button" className={s.chip} aria-pressed={k === course} onClick={() => setCourse(k)}
              data-coupon={detailed && c.couponCourses.includes(k) ? "" : undefined}
              title={detailed && c.couponCourses.includes(k) ? `Coupon applies to ${k}` : undefined}>{k}</button>
          ))}
        </div>
        <div className={s.foot}>
          {c.id && !isCovered ? (
            // Just looking, not applying: no account needed.
            <Link href={directoryHref(c.id, c.slug)} className={s.chip} style={{ borderRadius: 999, padding: "8px 16px", background: "var(--_a)", color: "#fff", borderColor: "var(--_a)" }}>
              View college
            </Link>
          ) : (
            // A real, live coupon (c.id) goes on to the college page, where Register applies the coupon and takes payment.
            <Button variant="primary" size="sm" iconLeft={isCovered ? "ticket" : undefined} className={s.apply} loading={checking} onClick={onApply}>
              {isCovered ? "Apply with coupon" : "Apply"}
            </Button>
          )}
          {/* The button already says when the coupon applies, so only the exception is shown. */}
          {detailed && discount ? (
            <span className={s.discount} aria-live="polite">{discount}</span>
          ) : (
            <span className={isCovered ? "sr-only" : s.notCovered} aria-live="polite">
              {isCovered ? `Coupon applies to ${course}` : `No coupon for ${course}`}
            </span>
          )}
          {detailed && c.id && isCovered && (
            <Link href={directoryHref(c.id, c.slug)} className={s.details}>Details<Icon name="chevronRight" size={13} /></Link>
          )}
        </div>
      </div>
    </article>
  );
}

const covered = (c: CouponCollege, course: string) => c.couponCourses.includes(course);
