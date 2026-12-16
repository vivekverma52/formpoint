/**
 * SAMPLE DATA — illustrative only.
 * Top-level categories for the header menu and /category pages. Each has four sections:
 * courses, college / exam application forms, counselling and colleges.
 * Entries that match a college or course in sample.ts link to its real page;
 * the rest point at their section on the category page until those pages exist.
 */
import { collegesHref } from "../filters";
import type { CourseKey, Stream } from "../types";
import { COLLEGES, COURSES } from "./sample";

export interface CategoryItem {
  label: string;
  note?: string;
  href?: string;
  /** Application window for forms, as ISO dates (YYYY-MM-DD). Leave out until announced. */
  opens?: string;
  closes?: string;
}

export interface Category {
  slug: string;
  label: string;
  /** One word for the header menu, e.g. "Engineering" (label is the full name, used on the category page). */
  short: string;
  /** The college stream this category maps to, for the header College menu (the home "All streams" table filtered by it). */
  stream?: Stream;
  description: string;
  counselling: CategoryItem[];
  colleges: CategoryItem[];
  courses: CategoryItem[];
  forms: CategoryItem[];
}

export const CATEGORY_SECTIONS = [
  { key: "courses", id: "courses", title: "Courses" },
  { key: "forms", id: "application-forms", title: "Application forms" },
  { key: "counselling", id: "counselling", title: "Counselling" },
  { key: "colleges", id: "colleges", title: "Colleges" },
] as const;

const item = (label: string, note?: string, href?: string, window?: { opens: string; closes: string }): CategoryItem => ({ label, note, href, ...window });

/** Official application portals (open in a new tab). */
const JEE_MAIN_FORM = "https://examinationservices.nic.in/JeeMaink2027/root/Home.aspx?enc=Ei4cajBkK1gZSfgr53ImFVj34FesvYg1WX45sPjGXBr/RK0fiT9U+NCx0+00pns5";

function college(slug: string): CategoryItem {
  const c = COLLEGES.find((x) => x.slug === slug);
  if (!c) throw new Error(`Unknown college slug in categories: ${slug}`);
  return { label: c.name, note: c.city, href: `/college/${c.slug}` };
}

function course(key: CourseKey): CategoryItem {
  const c = COURSES.find((x) => x.key === key);
  if (!c) throw new Error(`Unknown course in categories: ${key}`);
  return { label: c.key, note: c.fullName, href: collegesHref({ course: c.key }) };
}

export const CATEGORIES: Category[] = [
  {
    slug: "engineering-technology",
    label: "Engineering & Technology",
    short: "Engineering",
    stream: "Engineering",
    description: "Engineering entrance exams, counselling rounds, colleges and courses in one place.",
    counselling: [item("JoSAA", "IITs, NITs, IIITs and GFTIs"), item("CSAB", "Special rounds for NITs and GFTIs"), item("MHT CET CAP", "Maharashtra"), item("WBJEE counselling", "West Bengal"), item("KCET counselling", "Karnataka"), item("COMEDK UGET counselling", "Karnataka private colleges")],
    colleges: [college("iit-madras"), college("iit-delhi"), college("iit-bombay"), college("nit-trichy"), college("bits-pilani"), college("iiit-hyderabad")],
    courses: [course("B.Tech"), course("M.Tech"), item("B.Arch", "Bachelor of Architecture"), item("Polytechnic diploma", "Diploma in Engineering")],
    forms: [item("JEE Main", "NTA", JEE_MAIN_FORM, { opens: "2026-12-07", closes: "2027-01-02" }), item("JEE Advanced", "IITs", "https://jeeadv.ac.in"), item("BITSAT", "BITS Pilani", "https://www.bitsadmission.com"), item("VITEEE", "VIT", "https://viteee.vit.ac.in"), item("MHT CET", "Maharashtra CET Cell", "https://cetcell.mahacet.org"), item("WBJEE", "WBJEEB", "https://wbjeeb.nic.in")],
  },
  {
    slug: "management-mba",
    label: "Management & MBA",
    short: "Management",
    stream: "Management",
    description: "MBA and BBA entrance exams, admission rounds and top business schools.",
    counselling: [item("IIM Common Admission Process", "Participating IIMs"), item("MAH MBA CET CAP", "Maharashtra"), item("TANCET MBA counselling", "Tamil Nadu"), item("CMAT counselling", "AICTE-approved colleges")],
    colleges: [college("iim-ahmedabad"), college("iim-bangalore"), college("fms-delhi")],
    courses: [course("MBA"), course("BBA"), item("PGDM", "Post Graduate Diploma in Management"), item("Executive MBA", "For working professionals")],
    forms: [item("CAT", "IIMs", "https://iimcat.ac.in"), item("XAT", "XLRI", "https://xatonline.in"), item("CMAT", "NTA", "https://cmat.nta.nic.in"), item("SNAP", "Symbiosis", "https://www.snaptest.org"), item("NMAT", "GMAC", "https://www.mba.com/exams/nmat"), item("IPMAT", "IIM Indore", "https://www.iimidr.ac.in")],
  },
  {
    slug: "medicine-healthcare",
    label: "Medicine & Healthcare",
    short: "Medical",
    stream: "Medical",
    description: "NEET, medical counselling and colleges for MBBS, nursing and allied health.",
    counselling: [item("MCC NEET UG counselling", "All-India quota seats"), item("MCC NEET PG counselling", "All-India quota seats"), item("State quota counselling", "State medical seats"), item("AACCC counselling", "AYUSH courses")],
    colleges: [college("aiims-delhi"), college("cmc-vellore")],
    courses: [course("MBBS"), course("B.Sc Nursing"), item("BDS", "Bachelor of Dental Surgery"), item("BAMS", "Bachelor of Ayurvedic Medicine & Surgery"), item("B.Pharm", "Bachelor of Pharmacy")],
    forms: [item("NEET UG", "NTA", "https://neet.nta.nic.in"), item("NEET PG", "NBEMS", "https://natboard.edu.in"), item("INI CET", "AIIMS New Delhi", "https://www.aiimsexams.ac.in")],
  },
  {
    slug: "law",
    label: "Law",
    short: "Law",
    stream: "Law",
    description: "Law entrance exams, NLU counselling, law schools and courses.",
    counselling: [item("CLAT counselling", "Consortium of NLUs"), item("AILET admissions", "NLU Delhi"), item("MH CET Law CAP", "Maharashtra")],
    colleges: [college("nlsiu")],
    courses: [course("BA LLB"), course("LLM"), item("LLB (3 years)", "After graduation")],
    forms: [item("CLAT", "Consortium of NLUs", "https://consortiumofnlus.ac.in"), item("AILET", "NLU Delhi", "https://nationallawuniversitydelhi.in"), item("LSAT India"), item("MH CET Law", "Maharashtra CET Cell", "https://cetcell.mahacet.org")],
  },
  {
    slug: "government-jobs-civil-services",
    label: "Government Jobs & Civil Services",
    short: "Government",
    description: "Civil services and government recruitment exams, with guidance at each stage.",
    counselling: [item("UPSC civil services guidance", "Prelims, mains and interview"), item("State PSC guidance"), item("SSC exam guidance")],
    colleges: [item("LBSNAA, Mussoorie", "Training academy for civil services"), item("Indian Institute of Public Administration", "New Delhi")],
    courses: [course("BA"), item("Public Administration"), item("Political Science")],
    forms: [item("UPSC Civil Services", "UPSC", "https://upsconline.nic.in"), item("UPSC CAPF", "UPSC", "https://upsconline.nic.in"), item("SSC CGL", "SSC", "https://ssc.gov.in"), item("SSC CHSL", "SSC", "https://ssc.gov.in"), item("State PSC exams")],
  },
  {
    slug: "banking-insurance",
    label: "Banking & Insurance",
    short: "Banking",
    description: "Bank and insurance recruitment exams, training institutes and related courses.",
    counselling: [item("IBPS recruitment guidance", "PO, Clerk and SO"), item("SBI PO interview guidance"), item("RBI Grade B guidance")],
    colleges: [item("NIBM Pune", "National Institute of Bank Management"), item("IIBF Mumbai", "Indian Institute of Banking & Finance"), item("National Insurance Academy", "Pune")],
    courses: [course("B.Com"), item("BBA in Banking & Insurance"), item("PG Diploma in Banking"), item("JAIIB / CAIIB", "IIBF")],
    forms: [item("IBPS PO", "IBPS", "https://www.ibps.in"), item("IBPS Clerk", "IBPS", "https://www.ibps.in"), item("SBI PO", "SBI", "https://sbi.co.in/web/careers"), item("SBI Clerk", "SBI", "https://sbi.co.in/web/careers"), item("RBI Grade B", "RBI", "https://opportunities.rbi.org.in"), item("LIC AAO", "LIC", "https://licindia.in")],
  },
  {
    slug: "teaching-education",
    label: "Teaching & Education",
    short: "Teaching",
    description: "Teacher eligibility tests, B.Ed admissions and education colleges.",
    counselling: [item("B.Ed counselling", "State admission rounds"), item("D.El.Ed counselling", "State admission rounds")],
    colleges: [item("Regional Institutes of Education", "NCERT"), item("Jamia Millia Islamia", "Faculty of Education"), item("Banaras Hindu University", "Faculty of Education")],
    courses: [item("B.Ed", "Bachelor of Education"), item("D.El.Ed", "Diploma in Elementary Education"), item("M.Ed", "Master of Education"), course("BA")],
    forms: [item("CTET", "CBSE", "https://ctet.nic.in"), item("UGC NET", "NTA", "https://ugcnet.nta.ac.in"), item("State TET exams"), item("KVS recruitment", "Kendriya Vidyalaya Sangathan", "https://kvsangathan.nic.in"), item("NVS recruitment", "Navodaya Vidyalaya Samiti", "https://navodaya.gov.in")],
  },
  {
    slug: "commerce-finance-accounting",
    label: "Commerce, Finance & Accounting",
    short: "Commerce",
    stream: "Commerce",
    description: "Commerce colleges, professional courses like CA and CS, and their entrance forms.",
    counselling: [item("DU CSAS (UG)", "Delhi University, via CUET UG"), item("Career guidance for CA, CS and CMA")],
    colleges: [college("srcc"), college("christ")],
    courses: [course("B.Com"), course("BBA"), item("CA", "Chartered Accountancy"), item("CS", "Company Secretary"), item("CMA", "Cost & Management Accountancy")],
    forms: [item("CUET UG", "NTA", "https://cuet.nta.nic.in"), item("CA Foundation", "ICAI", "https://eservices.icai.org"), item("CSEET", "ICSI", "https://www.icsi.edu"), item("CMA Foundation", "ICMAI", "https://icmai.in")],
  },
  {
    slug: "school-university-entrance",
    label: "School & University Entrance",
    short: "Entrance",
    description: "School admission tests and central university entrance exams.",
    counselling: [item("DU CSAS (UG)", "Delhi University"), item("Navodaya admissions", "Class 6 and 9"), item("Sainik School admissions", "Class 6 and 9")],
    colleges: [item("Delhi University"), item("Banaras Hindu University"), item("Jawaharlal Nehru University")],
    courses: [course("BA"), course("B.Com"), item("B.Sc", "Bachelor of Science")],
    forms: [item("CUET UG", "NTA", "https://cuet.nta.nic.in"), item("CUET PG", "NTA", "https://exams.nta.ac.in/CUET-PG/"), item("JNVST", "Navodaya Vidyalaya Samiti", "https://navodaya.gov.in"), item("AISSEE", "NTA, for Sainik Schools", "https://exams.nta.ac.in/AISSEE/")],
  },
  {
    slug: "railways-psu",
    label: "Railways & PSU",
    short: "Railways",
    description: "Railway recruitment exams and PSU jobs, including recruitment through GATE.",
    counselling: [item("RRB document verification guidance"), item("PSU recruitment through GATE")],
    colleges: [item("National Academy of Indian Railways", "Vadodara"), item("IRICEN", "Pune")],
    courses: [course("B.Tech"), item("Polytechnic diploma", "Diploma in Engineering"), item("ITI", "Industrial Training Institute trades")],
    forms: [item("RRB NTPC", "RRBs", "https://www.rrbapply.gov.in"), item("RRB ALP", "RRBs", "https://www.rrbapply.gov.in"), item("RRB JE", "RRBs", "https://www.rrbapply.gov.in"), item("RRB Group D", "RRBs", "https://www.rrbapply.gov.in"), item("GATE", "IITs and IISc", "https://gate2027.iitm.ac.in")],
  },
  {
    slug: "defence-police",
    label: "Defence & Police",
    short: "Defence",
    description: "Defence and police entrance exams, SSB guidance and training academies.",
    counselling: [item("SSB interview guidance", "Army and Navy"), item("AFSB interview guidance", "Air Force")],
    colleges: [item("National Defence Academy", "Khadakwasla, Pune"), item("Indian Military Academy", "Dehradun"), item("Officers Training Academy", "Chennai"), item("SVP National Police Academy", "Hyderabad")],
    courses: [item("NDA programme", "BA, B.Sc and B.Tech streams"), course("B.Tech")],
    forms: [item("NDA & NA", "UPSC", "https://upsconline.nic.in"), item("CDS", "UPSC", "https://upsconline.nic.in"), item("AFCAT", "Indian Air Force", "https://afcat.cdac.in"), item("Agniveer", "Army, Navy and Air Force", "https://joinindianarmy.nic.in"), item("SSC GD Constable", "SSC", "https://ssc.gov.in"), item("UPSC CAPF", "UPSC", "https://upsconline.nic.in")],
  },
];

export const getCategory = (slug: string) => CATEGORIES.find((c) => c.slug === slug);

/** Where an item goes: its own page if one exists, otherwise its section on the category page. */
/** True for links that leave FormPoint (official portals): open them in a new tab. */
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** "2026-12-07" → "07 Dec 2026". Formatted by hand so server and browser always agree. */
export function formatFormDate(iso?: string) {
  if (!iso) return null;
  const [y, m, d] = iso.split("-");
  return `${d} ${MONTHS[Number(m) - 1]} ${y}`;
}

export const isExternal = (href: string) => /^https?:\/\//.test(href);

export const itemHref = (cat: Category, section: (typeof CATEGORY_SECTIONS)[number], it: CategoryItem) =>
  it.href ?? `/category/${cat.slug}#${section.id}`;
