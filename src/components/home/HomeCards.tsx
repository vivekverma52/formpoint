import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { Badge, IconTile, Icon, type IconName } from "@/components/ui";
import { DaysLeft, ExamWhen } from "@/components/ui/DaysLeft";
import { collegesHref } from "@/lib/filters";
import { count, dateShort, daysFrom, daysUntil, examStatus } from "@/lib/format";
import type { College, Course, Deadline, Exam, NewsItem, Scholarship, Stream, Tone } from "@/lib/types";
import s from "./HomeCards.module.css";

/** Stream → signal colour. Single source so tiles, plans and badges agree. */
export const STREAM_TONE: Record<Stream, Tone> = {
  Engineering: "blue", Management: "green", Medical: "red", Law: "amber", Commerce: "blue",
};
const STREAM_ICON: Record<Stream, IconName> = {
  Engineering: "gear", Management: "briefcase", Medical: "stethoscope", Law: "gavel", Commerce: "rupee",
};

/** One card per stream: the whole card opens the stream; course chips jump straight to a course.
 * prefetch: the stream listing is rendered per request, so by default only its loading skeleton would be prefetched. */
export function StudyPlanCard({ stream, label, collegeCount }: { stream: Stream; label: string; collegeCount: number }) {
  return (
    <article className={s.plan} data-stream={stream.toLowerCase()}>
      <span className={s.planIcon}><Icon name={STREAM_ICON[stream]} size={22} /></span>
      <h3><Link href={collegesHref({ stream })} prefetch className={s.planLink}>{label}</Link></h3>
      <p className={s.planCount}><span className="num">{count(collegeCount)}</span> colleges</p>
      <span className={s.planCta} aria-hidden>Explore<Icon name="arrowRight" size={14} /></span>
    </article>
  );
}

export function CourseTile({ course: c }: { course: Course }) {
  return (
    <Link href={collegesHref({ course: c.key })} className={s.tile} data-tone={STREAM_TONE[c.stream]}>
      <div>
        <span className={s.stream}>{c.stream}</span>
        <h3>{c.key}</h3>
        <p className="mute">{c.fullName}</p>
      </div>
      <dl className={s.tileMeta}>
        <div><dt>Colleges</dt><dd>{count(c.collegeCount)}</dd></div>
        <div><dt>Duration</dt><dd>{c.duration}</dd></div>
      </dl>
    </Link>
  );
}

export function DeadlineCard({ deadline: d, urgentWithinDays = 45 }: { deadline: Deadline; urgentWithinDays?: number }) {
  const days = daysUntil(d.date);
  const hot = days <= urgentWithinDays;
  return (
    <Link href={`/predictor?exam=${encodeURIComponent(d.exam)}`} className={s.deadline} data-hot={hot || undefined}>
      <span className={s.countdown}><span className="num"><DaysLeft date={d.date} serverDays={days} /></span><small>days left</small></span>
      <h3>{d.title}</h3>
      <p>{d.by} · <time dateTime={d.date}>{dateShort(d.date)}</time></p>
    </Link>
  );
}

/**
 * Entrance exam: a date badge tinted by timing (orange within 60 days, green later, grey once held),
 * name and conducting body on one line each, then a timing pill and how many colleges accept it.
 * Every card has the same lines, so a row of cards lines up exactly.
 */
export function ExamCard({ exam: e }: { exam: Exam }) {
  const d = new Date(`${e.date}T00:00:00+05:30`);
  const days = daysFrom(e.date);
  return (
    <Link href={`/predictor?exam=${encodeURIComponent(e.key)}`} className={s.exam} data-status={examStatus(days)}
      aria-label={`${e.fullName}, ${dateShort(e.date)}. View colleges and cutoffs`}>
      <time dateTime={e.date} className={s.examDate}>
        <b className="num">{String(d.getDate()).padStart(2, "0")}</b>
        <span>{d.toLocaleString("en-IN", { month: "short", timeZone: "Asia/Kolkata" })}</span>
      </time>
      <span className={s.examText}>
        <h3 title={e.fullName}>{e.fullName}</h3>
        <span className={s.examBy} title={e.conductedBy}>{e.conductedBy}</span>
        <span className={s.examFoot}>
          <ExamWhen date={e.date} serverDays={days} className={s.examWhen} />
          {e.acceptedBy > 0 && <span className={s.examAccept}><b className="num">{count(e.acceptedBy)}</b> {e.acceptedBy === 1 ? "college" : "colleges"}</span>}
        </span>
      </span>
      <Icon name="arrowRight" className={s.examArrow} />
    </Link>
  );
}

export function ScholarshipCard({ item }: { item: Scholarship }) {
  return (
    <div className={s.schol}>
      <span className={s.amount}><span className="num">{item.amount}</span><small> {item.per}</small></span>
      <h3>{item.name}</h3>
      <span className="eyebrow">{item.by}</span>
      <p>{item.eligibility}</p>
    </div>
  );
}

/** Each news topic's colour and icon. Unknown topics (backend categories) fall back to indigo. */
const NEWS_TOPIC: Record<string, readonly [string, IconName]> = {
  counselling: ["#2563eb", "chat"],
  medical: ["#e11d48", "stethoscope"],
  mba: ["#059669", "briefcase"],
  management: ["#059669", "briefcase"],
  exams: ["#7c3aed", "form"],
  placements: ["#d97706", "chart"],
  guides: ["#0d9488", "compass"],
  engineering: ["#4f46e5", "gear"],
  law: ["#b45309", "gavel"],
  scholarships: ["#c026d3", "award"],
};

/**
 * Hero news card, frosted so the hero's colour shows through. The topic sets the card's colour (--nc): a thin
 * gradient line along the top, a soft glow in the corner and the topic chip. The top line carries the date, or a
 * pulsing Live pill for running stories, so the card stays short enough for the row to fit on the first screen.
 */
export function NewsCard({ item }: { item: NewsItem }) {
  const [color, icon] = NEWS_TOPIC[item.category.toLowerCase()] ?? (["#4f46e5", "info"] as const);
  const date = item.date ? dateShort(item.date).replace(/ \d{4}$/, "") : "";
  return (
    <Link href={`/news/${item.slug}`} className={s.news} style={{ "--nc": color } as CSSProperties}>
      <span className={s.newsTop}>
        <span className={s.newsCat}><span className={s.newsIcon}><Icon name={icon} size={13} /></span>{item.category}</span>
        {item.live
          ? <span className={s.newsLive}><i aria-hidden />Live</span>
          : date && <time className={s.newsDate} dateTime={item.date}>{date}</time>}
      </span>
      <b className={s.newsTitle}>{item.title}</b>
    </Link>
  );
}

/** Set `prefetch` for a tool rendered per request (ƒ in the build output): links to cached pages prefetch in full anyway. */
export function ToolCard({ href, title, description, icon, tone, prefetch }: { href: string; title: string; description: string; icon: IconName; tone: Tone; prefetch?: boolean }) {
  return (
    <Link href={href} prefetch={prefetch} className={s.tool} data-tone={tone}>
      <IconTile tone={tone}><Icon name={icon} /></IconTile>
      <span><h3>{title}</h3><p>{description}</p></span>
      <span className={s.toolGo}>Open <Icon name="arrowRight" /></span>
    </Link>
  );
}

export function UniversityCard({ college: c, monogram }: { college: College; monogram: ReactNode }) {
  return (
    <div className={s.uni}>
      <Link href={`/college/${c.slug}`} className={s.uniTop}>
        {monogram}
        <h3>{c.fullName}</h3>
        <span className="mute">{c.city}, {c.state}</span>
        <Badge tone="blue">NIRF #{c.nirf} · {c.stream}</Badge>
      </Link>
      <div className={s.uniBot}>
        <Link href={`/college/${c.slug}#courses`}><Icon name="cap" /> Courses</Link>
        <Link href={`/college/${c.slug}#cutoff`}><Icon name="chart" /> Cutoffs</Link>
      </div>
    </div>
  );
}
