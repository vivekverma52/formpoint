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
const directoryHref = (id: string, slug: string) => `/directory/${encodeURIComponent(id)}${slug ? `/${encodeURIComponent(slug)}` : ""}`;

/** Stub accent colours, cycled per ticket (violet, green, amber, rose, blue). */
const ACCENTS = ["#7c3aed", "#047857", "#b45309", "#e11d48", "#2563eb"];
const INITIAL = 6;

/** Added to the home address while someone signs in with Google, so the application opens when they come back. */
const RESUME = { college: "apply", course: "applyCourse" } as const;

/**
 * Applying needs an account. Signed in: straight to the application (the form, or for a real coupon the college's
 * own registration page). Signed out: sign in first, then on to the same college and course.
 */
function useApplyToCollege() {
  const { open, requireSignIn } = useApply();
  const router = useRouter();
  return (c: CouponCollege, course: string) => {
    const page = c.id ? directoryHref(c.id, c.slug) : null;
    return requireSignIn(
      { reason: `Sign in to apply to ${c.name}.`, returnTo: page ?? `/?${new URLSearchParams({ [RESUME.college]: c.slug, [RESUME.course]: course })}#courses` },
      (contact) => (page ? router.push(page) : open([{ slug: c.slug, name: c.name }], course, contact)),
    );
  };
}

/**
 * "College forms with coupons" as tickets: a tinted stub (logo), a perforated tear line,
 * and a body where the student picks a course. Only courses the coupon covers get the discount.
 */
export function CouponTickets({ colleges }: { colleges: CouponCollege[] }) {
  const [all, setAll] = useState(false);
  const gridRef = useRef<HTMLDivElement>(null);
  const shown = all ? colleges : colleges.slice(0, INITIAL);
  const apply = useApplyToCollege();

  // Back from Google sign-in: open the application they were starting, and tidy the address so a refresh doesn't.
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
        <div className={s.chips} role="group" aria-label={`Courses at ${c.short}`}>
          {c.courses.map((k) => (
            <button key={k} type="button" className={s.chip} aria-pressed={k === course} onClick={() => setCourse(k)}>{k}</button>
          ))}
        </div>
        <div className={s.foot}>
          {c.id && !covered ? (
            // Just looking, not applying: no account needed.
            <Link href={directoryHref(c.id, c.slug)} className={s.chip} style={{ borderRadius: 999, padding: "8px 16px", background: "var(--_a)", color: "#fff", borderColor: "var(--_a)" }}>
              View college
            </Link>
          ) : (
            // A real, live coupon (c.id) goes on to the college page, where Register applies the coupon and takes payment.
            <Button variant="primary" size="sm" loading={checking} onClick={onApply}>
              {covered ? "Apply with coupon" : "Apply"}
            </Button>
          )}
          {/* The button already says when the coupon applies, so only the exception is shown. */}
          <span className={covered ? "sr-only" : s.notCovered} aria-live="polite">
            {covered ? `Coupon applies to ${course}` : `No coupon for ${course}`}
          </span>
        </div>
      </div>
    </article>
  );
}
