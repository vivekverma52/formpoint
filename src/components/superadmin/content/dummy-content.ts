/**
 * Landing / CMS dummy store for Super Admin.
 * Seeded from sample data; mutations stay in-memory.
 */
import { CATEGORIES, type CategoryItem } from "@/lib/data/categories";
import {
  COUPON_COLLEGES,
  COLLEGES,
  DEADLINES,
  EXAMS,
  NEWS,
  SCHOLARSHIPS,
} from "@/lib/data/sample";
import type { Tone } from "@/lib/types";

let seq = 0;
export const newId = (prefix: string) => `${prefix}_${++seq}_${Date.now().toString(36)}`;

export interface HomeSection {
  id: string;
  key: string;
  title: string;
  visible: boolean;
  sortOrder: number;
}

export interface HomeCms {
  tickerText: string;
  tickerCtaLabel: string;
  heroLine1: string;
  heroLine2: string;
  sections: HomeSection[];
}

export interface ToolCardItem {
  id: string;
  title: string;
  description: string;
  href: string;
  icon: string;
  tone: Tone;
  sortOrder: number;
  active: boolean;
}

export interface FeaturedConfig {
  collegeSlugs: string[];
  courseTabKeys: string[];
  tools: ToolCardItem[];
}

export interface ContentNews {
  id: string;
  slug: string;
  category: string;
  title: string;
  body: string;
  date: string;
  live: boolean;
  published: boolean;
}

export interface ContentExam {
  id: string;
  key: string;
  fullName: string;
  conductedBy: string;
  date: string;
  unit: "rank" | "pct" | "score";
  acceptedBy: number;
  active: boolean;
}

export interface ContentDeadline {
  id: string;
  title: string;
  by: string;
  date: string;
  exam: string;
  active: boolean;
}

export interface ContentScholarship {
  id: string;
  name: string;
  by: string;
  amount: string;
  per: string;
  eligibility: string;
  active: boolean;
}

export interface ContentCoupon {
  id: string;
  slug: string;
  short: string;
  name: string;
  city: string;
  logo: string;
  courses: string[];
  couponCourses: string[];
  active: boolean;
}

export interface ContentCategoryItem extends CategoryItem {
  id: string;
}

export interface ContentCategory {
  id: string;
  slug: string;
  label: string;
  description: string;
  counselling: ContentCategoryItem[];
  colleges: ContentCategoryItem[];
  courses: ContentCategoryItem[];
  forms: ContentCategoryItem[];
  active: boolean;
}

export interface RankAgency {
  id: string;
  key: string;
  label: string;
}

export interface CollegeRankRow {
  id: string;
  collegeSlug: string;
  collegeName: string;
  agencyKey: string;
  year: number;
  rank: number;
  stream: string;
}

export interface CategoryRelaxRow {
  id: string;
  category: string;
  rankMult: number;
  relax: number;
}

export interface JeecurvePoint {
  id: string;
  marks: number;
  percentile: number;
}

export interface PredictorConfig {
  categoryRelax: CategoryRelaxRow[];
  jeeCurve: JeecurvePoint[];
  jeeCandidates: number;
}

export interface LeadItem {
  id: string;
  name: string;
  phone: string;
  email: string;
  course: string;
  city: string;
  status: "new" | "contacted" | "closed";
  createdAt: string;
  note: string;
}

export interface LeadSettings {
  popupDelaySec: number;
  popupTitle: string;
  popupBody: string;
  enabled: boolean;
}

export interface ContentState {
  home: HomeCms;
  featured: FeaturedConfig;
  news: ContentNews[];
  exams: ContentExam[];
  deadlines: ContentDeadline[];
  scholarships: ContentScholarship[];
  coupons: ContentCoupon[];
  categories: ContentCategory[];
  rankAgencies: RankAgency[];
  ranks: CollegeRankRow[];
  predictor: PredictorConfig;
  leads: LeadItem[];
  leadSettings: LeadSettings;
}

function mapItems(items: CategoryItem[], prefix: string): ContentCategoryItem[] {
  return items.map((it, i) => ({
    id: `${prefix}_${i}`,
    label: it.label,
    note: it.note,
    href: it.href,
  }));
}

export function seedContent(): ContentState {
  seq = 0;

  const home: HomeCms = {
    tickerText: "Admissions 2027 are open. Apply to several colleges with one form and track every application in one place.",
    tickerCtaLabel: "Talk to an advisor free",
    heroLine1: "One Platform . Every Stream",
    heroLine2: "A Future Without Limits",
    sections: [
      { id: "sec_ticker", key: "ticker", title: "Announcement ticker", visible: true, sortOrder: 1 },
      { id: "sec_news", key: "news", title: "Latest admission news", visible: true, sortOrder: 2 },
      { id: "sec_forms", key: "deadlines", title: "Opportunity Hub", visible: true, sortOrder: 3 },
      { id: "sec_streams", key: "plans", title: "Explore stream", visible: true, sortOrder: 4 },
      { id: "sec_tools", key: "tools", title: "Plan your admission", visible: true, sortOrder: 5 },
      { id: "sec_coupons", key: "coupons", title: "College forms with coupons", visible: true, sortOrder: 6 },
      { id: "sec_featured", key: "featured", title: "Top universities", visible: true, sortOrder: 7 },
      { id: "sec_course_tabs", key: "courseTabs", title: "Course-wise top colleges", visible: true, sortOrder: 8 },
      { id: "sec_exams", key: "exams", title: "Top entrance exams", visible: true, sortOrder: 9 },
      { id: "sec_scholarships", key: "scholarships", title: "Scholarships", visible: true, sortOrder: 10 },
    ],
  };

  const featured: FeaturedConfig = {
    collegeSlugs: ["iit-madras", "iit-bombay", "iit-delhi", "iim-ahmedabad", "aiims-delhi", "nlsiu", "bits-pilani", "iiit-hyderabad"],
    courseTabKeys: ["B.Tech", "MBA", "MBBS", "BA LLB", "B.Com", "BBA"],
    tools: [
      { id: "tool_1", title: "College predictor", description: "See where your rank gets you, by category.", href: "/predictor", icon: "target", tone: "blue", sortOrder: 1, active: true },
      { id: "tool_2", title: "Rank predictor", description: "Turn JEE Main marks into an expected rank.", href: "/predictor?mode=rank", icon: "calculator", tone: "green", sortOrder: 2, active: true },
      { id: "tool_3", title: "Rankings, side by side", description: "Four agencies in one table, by stream and zone.", href: "/rankings", icon: "trophy", tone: "blue", sortOrder: 3, active: true },
      { id: "tool_4", title: "Compare colleges", description: "Fees, packages and payback for up to three.", href: "/compare", icon: "compare", tone: "amber", sortOrder: 4, active: true },
      { id: "tool_5", title: "One-form apply", description: "Shortlist colleges and apply to all at once.", href: "/shortlist", icon: "form", tone: "red", sortOrder: 5, active: true },
    ],
  };

  const news: ContentNews[] = NEWS.map((n) => ({
    id: `news_${n.slug}`,
    slug: n.slug,
    category: n.category,
    title: n.title,
    body: `${n.title}\n\nFull article body will load from the newsroom CMS. This is demo copy for Super Admin editing.`,
    date: n.date,
    live: Boolean(n.live),
    published: true,
  }));

  const exams: ContentExam[] = EXAMS.map((e) => ({
    id: `exam_${e.key.replace(/\s+/g, "_")}`,
    key: e.key,
    fullName: e.fullName,
    conductedBy: e.conductedBy,
    date: e.date,
    unit: e.unit,
    acceptedBy: e.acceptedBy,
    active: true,
  }));

  const deadlines: ContentDeadline[] = DEADLINES.map((d, i) => ({
    id: `dl_${i}_${d.date}`,
    title: d.title,
    by: d.by,
    date: d.date,
    exam: d.exam,
    active: true,
  }));

  const scholarships: ContentScholarship[] = SCHOLARSHIPS.map((s, i) => ({
    id: `sch_${i}`,
    name: s.name,
    by: s.by,
    amount: s.amount,
    per: s.per,
    eligibility: s.eligibility,
    active: true,
  }));

  const coupons: ContentCoupon[] = COUPON_COLLEGES.map((c) => ({
    id: `cpn_${c.slug}`,
    slug: c.slug,
    short: c.short,
    name: c.name,
    city: c.city,
    logo: c.logo,
    courses: [...c.courses],
    couponCourses: [...c.couponCourses],
    active: true,
  }));

  const categories: ContentCategory[] = CATEGORIES.map((c) => ({
    id: `cat_${c.slug}`,
    slug: c.slug,
    label: c.label,
    description: c.description,
    counselling: mapItems(c.counselling, `cat_${c.slug}_counselling`),
    colleges: mapItems(c.colleges, `cat_${c.slug}_colleges`),
    courses: mapItems(c.courses, `cat_${c.slug}_courses`),
    forms: mapItems(c.forms, `cat_${c.slug}_forms`),
    active: true,
  }));

  const rankAgencies: RankAgency[] = [
    { id: "ag_nirf", key: "nirf", label: "NIRF" },
    { id: "ag_india_today", key: "india-today", label: "India Today" },
    { id: "ag_week", key: "the-week", label: "The Week" },
    { id: "ag_outlook", key: "outlook", label: "Outlook" },
  ];

  const ranks: CollegeRankRow[] = COLLEGES.flatMap((c) => {
    const base = c.nirf || 50;
    return [
      { id: `rank_${c.slug}_nirf`, collegeSlug: c.slug, collegeName: c.name, agencyKey: "nirf", year: 2026, rank: c.nirf, stream: c.stream },
      { id: `rank_${c.slug}_india-today`, collegeSlug: c.slug, collegeName: c.name, agencyKey: "india-today", year: 2026, rank: base + 3, stream: c.stream },
      { id: `rank_${c.slug}_the-week`, collegeSlug: c.slug, collegeName: c.name, agencyKey: "the-week", year: 2026, rank: base + 5, stream: c.stream },
      { id: `rank_${c.slug}_outlook`, collegeSlug: c.slug, collegeName: c.name, agencyKey: "outlook", year: 2026, rank: base + 7, stream: c.stream },
    ];
  });

  const predictor: PredictorConfig = {
    categoryRelax: [
      { id: "cr_gen", category: "General", rankMult: 1, relax: 0 },
      { id: "cr_ews", category: "EWS", rankMult: 1.3, relax: 0.6 },
      { id: "cr_obc", category: "OBC", rankMult: 1.6, relax: 1.2 },
      { id: "cr_sc", category: "SC", rankMult: 4.5, relax: 4 },
      { id: "cr_st", category: "ST", rankMult: 7, relax: 6 },
    ],
    jeeCurve: (
      [
        [300, 100], [250, 99.99], [200, 99.6], [180, 99.2], [150, 98.4], [120, 96.6],
        [100, 94.2], [80, 89], [60, 79], [40, 58], [20, 25], [0, 0],
      ] as const
    ).map(([marks, percentile], i) => ({ id: `jee_${i}`, marks, percentile })),
    jeeCandidates: 1_400_000,
  };

  const leads: LeadItem[] = [
    { id: "lead_1", name: "Aarav Sharma", phone: "9876543210", email: "aarav@example.com", course: "B.Tech", city: "Delhi", status: "new", createdAt: "2026-10-12T09:20:00Z", note: "Asked about IIT counselling" },
    { id: "lead_2", name: "Diya Patel", phone: "9811122233", email: "diya@example.com", course: "MBA", city: "Bengaluru", status: "contacted", createdAt: "2026-10-11T14:05:00Z", note: "Wants IIM shortlist help" },
    { id: "lead_3", name: "Kabir Singh", phone: "9900011122", email: "", course: "MBBS", city: "Chennai", status: "new", createdAt: "2026-10-11T08:40:00Z", note: "" },
    { id: "lead_4", name: "Meera Iyer", phone: "9822233344", email: "meera@example.com", course: "BA LLB", city: "Mumbai", status: "closed", createdAt: "2026-10-09T11:15:00Z", note: "Joined NLSIU webinar" },
  ];

  const leadSettings: LeadSettings = {
    popupDelaySec: 20,
    popupTitle: "Talk to an admissions advisor",
    popupBody: "One platform for every stream: find colleges, track exam forms and apply with one profile.",
    enabled: true,
  };

  return {
    home,
    featured,
    news,
    exams,
    deadlines,
    scholarships,
    coupons,
    categories,
    rankAgencies,
    ranks,
    predictor,
    leads,
    leadSettings,
  };
}
