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
    forms: [
      // JEE Main 2027 Session 1, Indian dates from GET /exams (JEE_MAIN). Update both when Session 2 is announced.
      item("JEE Main", "NTA", JEE_MAIN_FORM, { opens: "2026-10-24", closes: "2026-11-22" }),
      item("JEE Advanced", "IITs", "https://jeeadv.ac.in"),
      item("BITSAT", "BITS Pilani", "https://www.bitsadmission.com"),
      item("VITEEE", "VIT", "https://viteee.vit.ac.in"),
      item("MHT CET", "Maharashtra CET Cell", "https://cetcell.mahacet.org"),
      item("WBJEE", "WBJEEB", "https://wbjeeb.nic.in"),
      item("GATE", "IITs and IISc, for M.Tech", "https://gate2027.iitm.ac.in"),
      item("KCET", "KEA, Karnataka", "https://cetonline.karnataka.gov.in/kea/"),
      item("TG EAPCET", "TGCHE, Telangana", "https://eapcet.tgche.ac.in"),
      item("AP EAPCET", "APSCHE, Andhra Pradesh", "https://cets.apsche.ap.gov.in"),
      item("KEAM", "CEE Kerala", "https://cee.kerala.gov.in"),
      item("GUJCET", "GSEB, Gujarat", "https://gujcet.gseb.org"),
      item("OJEE", "OJEE Board, Odisha", "https://ojee.nic.in"),
      item("BCECE", "BCECE Board, Bihar", "https://bceceboard.bihar.gov.in"),
      item("CUSAT CAT", "Cochin University of Science and Technology", "https://admissions.cusat.ac.in"),
      item("IPU CET", "GGSIPU, Delhi", "https://ipu.admissions.nic.in"),
      item("NATA", "Council of Architecture", "https://www.nata.in"),
      item("TNEA", "Directorate of Technical Education, Tamil Nadu", "https://www.tneaonline.org"),
      item("JEECUP", "Joint Entrance Examination Council, Uttar Pradesh", "https://jeecup.admissions.nic.in"),
      item("COMEDK UGET", "COMEDK, for private colleges in Karnataka", "https://www.comedk.org"),
      item("SRMJEEE", "SRM Institute of Science and Technology", "https://www.srmist.edu.in"),
      item("MET", "Manipal Academy of Higher Education", "https://www.manipal.edu"),
      item("AEEE", "Amrita Vishwa Vidyapeetham", "https://www.amrita.edu"),
      item("KIITEE", "KIIT, Bhubaneswar", "https://kiitee.kiit.ac.in"),
      item("LPUNEST", "Lovely Professional University", "https://www.lpu.in"),
      item("SITEEE", "Symbiosis International University", "https://www.set-test.org"),
      item("UPESEAT", "UPES, Dehradun", "https://www.upes.ac.in/admissions"),
      item("PESSAT", "PES University, Bengaluru", "https://pes.edu"),
    ],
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
    forms: [
      item("CAT", "IIMs", "https://iimcat.ac.in"),
      item("XAT", "XLRI", "https://xatonline.in"),
      item("CMAT", "NTA", "https://cmat.nta.nic.in"),
      item("SNAP", "Symbiosis", "https://www.snaptest.org"),
      item("NMAT", "GMAC", "https://www.mba.com/exams/nmat"),
      item("IPMAT", "IIM Indore", "https://www.iimidr.ac.in"),
      item("MAH MBA CET", "Maharashtra CET Cell", "https://cetcell.mahacet.org"),
      item("MAH BBA/BCA CET", "Maharashtra CET Cell", "https://cetcell.mahacet.org"),
      item("TANCET", "Anna University, Tamil Nadu", "https://tancet.annauniv.edu"),
      item("TG ICET", "TGCHE, Telangana", "https://icet.tgche.ac.in"),
      item("AP ICET", "APSCHE, Andhra Pradesh", "https://cets.apsche.ap.gov.in"),
      item("KMAT Kerala", "CEE Kerala", "https://cee.kerala.gov.in"),
      item("Karnataka PGCET", "KEA, Karnataka", "https://cetonline.karnataka.gov.in/kea/"),
      item("JIPMAT", "NTA, for IIM Bodh Gaya and IIM Jammu", "https://exams.nta.nic.in/jipmat/"),
      item("IPMAT Rohtak", "IIM Rohtak", "https://www.iimrohtak.ac.in"),
      item("MAT", "AIMA", "https://mat.aima.in"),
      item("ATMA", "AIMS", "https://www.atmaaims.com"),
      item("GMAT", "GMAC", "https://www.mba.com/exams/gmat-exam"),
      item("MICAT", "MICA, Ahmedabad", "https://www.mica.ac.in"),
      item("IBSAT", "ICFAI Business School", "https://ibsindia.org"),
    ],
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
    forms: [
      item("NEET UG", "NTA", "https://neet.nta.nic.in"),
      item("NEET PG", "NBEMS", "https://natboard.edu.in"),
      item("INI CET", "AIIMS New Delhi", "https://www.aiimsexams.ac.in"),
      item("CMC Vellore", "Christian Medical College", "https://admissions.cmcvellore.ac.in"),
      item("NEET MDS", "NBEMS", "https://natboard.edu.in"),
      item("NEET SS", "NBEMS", "https://natboard.edu.in"),
      item("FMGE", "NBEMS", "https://natboard.edu.in"),
      item("GPAT", "NBEMS", "https://natboard.edu.in"),
      item("AIAPGET", "NTA", "https://exams.nta.nic.in/aiapget/"),
      item("DNB PDCET", "NBEMS", "https://natboard.edu.in"),
      item("AIIMS B.Sc Nursing", "AIIMS New Delhi", "https://www.aiimsexams.ac.in"),
      item("AIIMS Paramedical", "AIIMS New Delhi", "https://www.aiimsexams.ac.in"),
      item("AIIMS NORCET", "AIIMS New Delhi", "https://www.aiimsexams.ac.in"),
      item("PGIMER courses", "PGIMER, Chandigarh", "https://pgimer.edu.in"),
    ],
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
    forms: [
      item("CLAT", "Consortium of NLUs", "https://consortiumofnlus.ac.in"),
      item("AILET", "NLU Delhi", "https://nationallawuniversitydelhi.in"),
      item("SLAT", "Symbiosis International University", "https://www.slat-test.org"),
      item("MH CET Law", "Maharashtra CET Cell", "https://cetcell.mahacet.org"),
      item("TG LAWCET", "TGCHE, Telangana", "https://lawcet.tgche.ac.in"),
      item("AP LAWCET", "APSCHE, Andhra Pradesh", "https://cets.apsche.ap.gov.in"),
      item("KLEE", "CEE Kerala", "https://cee.kerala.gov.in"),
      item("AIBE", "Bar Council of India", "https://www.allindiabarexamination.com"),
      item("State judicial services"),
      item("NLAT", "NMIMS", "https://law.nmims.edu"),
      item("ULSAT", "UPES, Dehradun", "https://www.upes.ac.in/admissions"),
      item("LSAT India"),
    ],
  },
  {
    slug: "government-jobs-civil-services",
    label: "Government Jobs & Civil Services",
    short: "Government",
    description: "Civil services and government recruitment exams, with guidance at each stage.",
    counselling: [item("UPSC civil services guidance", "Prelims, mains and interview"), item("State PSC guidance"), item("SSC exam guidance")],
    colleges: [item("LBSNAA, Mussoorie", "Training academy for civil services"), item("Indian Institute of Public Administration", "New Delhi")],
    courses: [course("BA"), item("Public Administration"), item("Political Science")],
    forms: [
      item("UPSC Civil Services", "UPSC", "https://upsconline.nic.in"),
      item("UPSC CAPF", "UPSC", "https://upsconline.nic.in"),
      item("SSC CGL", "SSC", "https://ssc.gov.in"),
      item("SSC CHSL", "SSC", "https://ssc.gov.in"),
      item("UPSC ESE", "UPSC", "https://upsconline.nic.in"),
      item("UPSC IFoS", "UPSC", "https://upsconline.nic.in"),
      item("UPSC CMS", "UPSC", "https://upsconline.nic.in"),
      item("UPSC IES/ISS", "UPSC", "https://upsconline.nic.in"),
      item("UPSC EPFO", "UPSC", "https://upsconline.nic.in"),
      item("SSC MTS", "SSC", "https://ssc.gov.in"),
      item("SSC JE", "SSC", "https://ssc.gov.in"),
      item("SSC Stenographer", "SSC", "https://ssc.gov.in"),
      item("SSC Selection Post", "SSC", "https://ssc.gov.in"),
      item("UPPSC", "Uttar Pradesh Public Service Commission", "https://uppsc.up.nic.in"),
      item("BPSC", "Bihar Public Service Commission", "https://bpsc.bihar.gov.in"),
      item("MPSC", "Maharashtra Public Service Commission", "https://mpsc.gov.in"),
      item("RPSC", "Rajasthan Public Service Commission", "https://rpsc.rajasthan.gov.in"),
      item("MPPSC", "Madhya Pradesh Public Service Commission", "https://mppsc.mp.gov.in"),
      item("TNPSC", "Tamil Nadu Public Service Commission", "https://tnpsc.gov.in"),
      item("KPSC", "Karnataka Public Service Commission", "https://kpsc.karnataka.gov.in"),
      item("WBPSC", "West Bengal Public Service Commission", "https://psc.wb.gov.in"),
      item("GPSC", "Gujarat Public Service Commission", "https://gpsc.gujarat.gov.in"),
      item("Kerala PSC", "Kerala Public Service Commission", "https://www.keralapsc.gov.in"),
      item("TGPSC", "Telangana Public Service Commission", "https://www.tgpsc.gov.in"),
      item("APPSC", "Andhra Pradesh Public Service Commission", "https://psc.ap.gov.in"),
      item("HPSC", "Haryana Public Service Commission", "https://hpsc.gov.in"),
      item("PPSC", "Punjab Public Service Commission", "https://ppsc.gov.in"),
      item("OPSC", "Odisha Public Service Commission", "https://www.opsc.gov.in"),
      item("JPSC", "Jharkhand Public Service Commission", "https://www.jpsc.gov.in"),
      item("CGPSC", "Chhattisgarh Public Service Commission", "https://psc.cg.gov.in"),
      item("UKPSC", "Uttarakhand Public Service Commission", "https://psc.uk.gov.in"),
      item("UPSSSC PET", "UPSSSC, Uttar Pradesh", "https://upsssc.gov.in"),
      item("RSSB CET", "RSSB, Rajasthan", "https://rssb.rajasthan.gov.in"),
      item("HSSC CET", "HSSC, Haryana", "https://hssc.gov.in"),
      item("DSSSB", "Delhi government", "https://dsssb.delhi.gov.in"),
      item("BSSC", "Bihar Staff Selection Commission", "https://bssc.bihar.gov.in"),
      item("India Post GDS", "Department of Posts", "https://indiapostgdsonline.gov.in"),
      item("FCI recruitment", "Food Corporation of India", "https://fci.gov.in"),
      item("ESIC recruitment", "Employees' State Insurance Corporation", "https://www.esic.gov.in"),
      item("State PSC exams"),
    ],
  },
  {
    slug: "banking-insurance",
    label: "Banking & Insurance",
    short: "Banking",
    description: "Bank and insurance recruitment exams, training institutes and related courses.",
    counselling: [item("IBPS recruitment guidance", "PO, Clerk and SO"), item("SBI PO interview guidance"), item("RBI Grade B guidance")],
    colleges: [item("NIBM Pune", "National Institute of Bank Management"), item("IIBF Mumbai", "Indian Institute of Banking & Finance"), item("National Insurance Academy", "Pune")],
    courses: [course("B.Com"), item("BBA in Banking & Insurance"), item("PG Diploma in Banking"), item("JAIIB / CAIIB", "IIBF")],
    forms: [
      item("IBPS PO", "IBPS", "https://www.ibps.in"),
      item("IBPS Clerk", "IBPS", "https://www.ibps.in"),
      item("SBI PO", "SBI", "https://sbi.co.in/web/careers"),
      item("SBI Clerk", "SBI", "https://sbi.co.in/web/careers"),
      item("RBI Grade B", "RBI", "https://opportunities.rbi.org.in"),
      item("LIC AAO", "LIC", "https://licindia.in"),
      item("IBPS SO", "IBPS", "https://www.ibps.in"),
      item("IBPS RRB PO", "IBPS", "https://www.ibps.in"),
      item("IBPS RRB Clerk", "IBPS", "https://www.ibps.in"),
      item("SBI SO", "SBI", "https://sbi.co.in/web/careers"),
      item("RBI Assistant", "RBI", "https://opportunities.rbi.org.in"),
      item("NABARD Grade A", "NABARD", "https://www.nabard.org"),
      item("SIDBI Grade A", "SIDBI", "https://www.sidbi.in"),
      item("SEBI Grade A", "SEBI", "https://www.sebi.gov.in"),
      item("LIC ADO", "LIC", "https://licindia.in"),
      item("NIACL AO", "New India Assurance", "https://www.newindia.co.in"),
      item("UIIC AO", "United India Insurance", "https://uiic.co.in"),
      item("IRDAI Assistant Manager", "IRDAI", "https://irdai.gov.in"),
      item("JAIIB / CAIIB", "IIBF", "https://www.iibf.org.in"),
    ],
  },
  {
    slug: "teaching-education",
    label: "Teaching & Education",
    short: "Teaching",
    description: "Teacher eligibility tests, B.Ed admissions and education colleges.",
    counselling: [item("B.Ed counselling", "State admission rounds"), item("D.El.Ed counselling", "State admission rounds")],
    colleges: [item("Regional Institutes of Education", "NCERT"), item("Jamia Millia Islamia", "Faculty of Education"), item("Banaras Hindu University", "Faculty of Education")],
    courses: [item("B.Ed", "Bachelor of Education"), item("D.El.Ed", "Diploma in Elementary Education"), item("M.Ed", "Master of Education"), course("BA")],
    forms: [
      item("CTET", "CBSE", "https://ctet.nic.in"),
      item("UGC NET", "NTA", "https://ugcnet.nta.ac.in"),
      item("KVS recruitment", "Kendriya Vidyalaya Sangathan", "https://kvsangathan.nic.in"),
      item("NVS recruitment", "Navodaya Vidyalaya Samiti", "https://navodaya.gov.in"),
      item("CSIR NET", "NTA", "https://csirnet.nta.nic.in"),
      item("NCET", "NTA, for the 4-year ITEP", "https://exams.nta.nic.in/ncet/"),
      item("RIE CEE", "NCERT", "https://ncert.nic.in"),
      item("EMRS recruitment", "NESTS", "https://nests.tribal.gov.in"),
      item("UPTET", "UPESSC, Uttar Pradesh", "https://upessc.up.gov.in"),
      item("REET", "Rajasthan Board (BSER)", "https://rajeduboard.rajasthan.gov.in"),
      item("HTET", "Haryana Board (BSEH)", "https://bseh.org.in"),
      item("MAHA TET", "MSCE, Maharashtra", "https://mahatet.in"),
      item("TNTET", "TRB, Tamil Nadu", "https://trb.tn.gov.in"),
      item("TG TET", "School Education Department, Telangana", "https://tgtet.aptonline.in"),
      item("BPSC TRE", "BPSC, Bihar", "https://bpsc.bihar.gov.in"),
      item("MAH B.Ed CET", "Maharashtra CET Cell", "https://cetcell.mahacet.org"),
      item("TG EDCET", "TGCHE, Telangana", "https://edcet.tgche.ac.in"),
      item("AP EDCET", "APSCHE, Andhra Pradesh", "https://cets.apsche.ap.gov.in"),
      item("AWES OST", "Army Welfare Education Society", "https://www.awesindia.com"),
      item("State TET exams"),
    ],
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
    forms: [
      item("CUET UG", "NTA", "https://cuet.nta.nic.in"),
      item("CA Foundation", "ICAI", "https://eservices.icai.org"),
      item("CSEET", "ICSI", "https://www.icsi.edu"),
      item("CMA Foundation", "ICMAI", "https://icmai.in"),
      item("NPAT", "NMIMS", "https://npat.nmims.edu"),
      item("Christ University entrance", "Christ (Deemed to be University)", "https://christuniversity.in"),
      item("CA Intermediate", "ICAI", "https://eservices.icai.org"),
      item("CA Final", "ICAI", "https://eservices.icai.org"),
      item("CS Executive", "ICSI", "https://www.icsi.edu"),
      item("CS Professional", "ICSI", "https://www.icsi.edu"),
      item("CMA Intermediate", "ICMAI", "https://icmai.in"),
      item("CMA Final", "ICMAI", "https://icmai.in"),
      item("ACET", "Institute of Actuaries of India", "https://www.actuariesindia.org"),
      item("NISM certification", "NISM, set up by SEBI", "https://www.nism.ac.in"),
      item("ACCA", "ACCA, UK", "https://www.accaglobal.com"),
      item("US CMA", "IMA, USA", "https://www.imaglobal.org"),
      item("CFA", "CFA Institute, USA", "https://www.cfainstitute.org"),
    ],
  },
  {
    slug: "school-university-entrance",
    label: "School & University Entrance",
    short: "Entrance",
    description: "School admission tests and central university entrance exams.",
    counselling: [item("DU CSAS (UG)", "Delhi University"), item("Navodaya admissions", "Class 6 and 9"), item("Sainik School admissions", "Class 6 and 9")],
    colleges: [item("Delhi University"), item("Banaras Hindu University"), item("Jawaharlal Nehru University")],
    courses: [course("BA"), course("B.Com"), item("B.Sc", "Bachelor of Science")],
    forms: [
      item("CUET UG", "NTA", "https://cuet.nta.nic.in"),
      item("CUET PG", "NTA", "https://exams.nta.nic.in/cuet-pg/"),
      item("SET", "Symbiosis International University", "https://www.set-test.org"),
      item("Christ University entrance", "Christ (Deemed to be University)", "https://christuniversity.in"),
      item("JNVST", "Navodaya Vidyalaya Samiti", "https://navodaya.gov.in"),
      item("AISSEE", "NTA, for Sainik Schools", "https://exams.nta.nic.in/aissee/"),
      item("NIFTEE", "NTA, for NIFT", "https://exams.nta.nic.in/niftee/"),
      item("NID DAT", "National Institute of Design", "https://admissions.nid.edu"),
      item("UCEED", "IIT Bombay", "https://www.uceed.iitb.ac.in"),
      item("CEED", "IIT Bombay", "https://www.ceed.iitb.ac.in"),
      item("NCHM JEE", "NTA, for hotel management", "https://exams.nta.nic.in/nchm-jee/"),
      item("IIT JAM", "IIT Kharagpur (2027)", "https://jam.iitkgp.ac.in"),
      item("IISER IAT", "IISERs", "https://iiseradmission.in"),
      item("NEST", "NISER and UM-DAE CEBS", "https://www.nestexam.in"),
      item("ISI admission", "Indian Statistical Institute", "https://www.isical.ac.in"),
      item("CMI entrance", "Chennai Mathematical Institute", "https://www.cmi.ac.in"),
      item("NIMCET", "NITs", "https://nimcet.admissions.nic.in"),
      item("ICAR AIEEA PG", "NTA, for ICAR", "https://exams.nta.nic.in/icar/"),
      item("AMU entrance", "Aligarh Muslim University", "https://www.amucontrollerexams.com"),
      item("JMI entrance", "Jamia Millia Islamia", "https://admission.jmi.ac.in"),
      item("IGNOU admission", "IGNOU", "https://ignouadmission.samarth.edu.in"),
      item("NIOS admission", "NIOS, for Class 10 and 12", "https://sdmis.nios.ac.in"),
      item("RMS CET", "Rashtriya Military Schools", "https://www.rashtriyamilitaryschools.edu.in"),
      item("Ashoka University admission", "Ashoka University, Sonipat", "https://www.ashoka.edu.in"),
      item("FLAME University admission", "FLAME University, Pune", "https://www.flame.edu.in"),
    ],
  },
  {
    slug: "railways-psu",
    label: "Railways & PSU",
    short: "Railways",
    description: "Railway recruitment exams and PSU jobs, including recruitment through GATE.",
    counselling: [item("RRB document verification guidance"), item("PSU recruitment through GATE")],
    colleges: [item("National Academy of Indian Railways", "Vadodara"), item("IRICEN", "Pune")],
    courses: [course("B.Tech"), item("Polytechnic diploma", "Diploma in Engineering"), item("ITI", "Industrial Training Institute trades")],
    forms: [
      item("RRB NTPC", "RRBs", "https://www.rrbapply.gov.in"),
      item("RRB ALP", "RRBs", "https://www.rrbapply.gov.in"),
      item("RRB JE", "RRBs", "https://www.rrbapply.gov.in"),
      item("RRB Group D", "RRBs", "https://www.rrbapply.gov.in"),
      item("GATE", "IITs and IISc", "https://gate2027.iitm.ac.in"),
      item("RRB Technician", "RRBs", "https://www.rrbapply.gov.in"),
      item("RRB Paramedical", "RRBs", "https://www.rrbapply.gov.in"),
      item("RRB Ministerial & Isolated", "RRBs", "https://www.rrbapply.gov.in"),
      item("RPF Constable", "Railway Protection Force", "https://www.rrbapply.gov.in"),
      item("RPF SI", "Railway Protection Force", "https://www.rrbapply.gov.in"),
      item("DMRC recruitment", "Delhi Metro", "https://delhimetrorail.com"),
      item("NTPC Limited", "NTPC, power company", "https://careers.ntpc.co.in/recruitment/"),
      item("ONGC", "Oil and Natural Gas Corporation", "https://ongcindia.com"),
      item("GAIL", "GAIL (India) Limited", "https://www.gailonline.com"),
      item("Power Grid", "Power Grid Corporation of India", "https://www.powergrid.in"),
      item("BHEL", "Bharat Heavy Electricals Limited", "https://careers.bhel.in"),
      item("SAIL", "Steel Authority of India Limited", "https://sailcareers.com"),
      item("Coal India", "Coal India Limited", "https://www.coalindia.in"),
      item("BEL", "Bharat Electronics Limited", "https://bel-india.in"),
      item("AAI", "Airports Authority of India", "https://www.aai.aero"),
      item("NPCIL", "Nuclear Power Corporation of India", "https://www.npcilcareers.co.in"),
      item("BARC OCES/DGFS", "Bhabha Atomic Research Centre", "https://www.barc.gov.in"),
      item("ISRO recruitment", "ISRO", "https://www.isro.gov.in"),
      item("DRDO CEPTAM", "DRDO", "https://www.drdo.gov.in"),
    ],
  },
  {
    slug: "defence-police",
    label: "Defence & Police",
    short: "Defence",
    description: "Defence and police entrance exams, SSB guidance and training academies.",
    counselling: [item("SSB interview guidance", "Army and Navy"), item("AFSB interview guidance", "Air Force")],
    colleges: [item("National Defence Academy", "Khadakwasla, Pune"), item("Indian Military Academy", "Dehradun"), item("Officers Training Academy", "Chennai"), item("SVP National Police Academy", "Hyderabad")],
    courses: [item("NDA programme", "BA, B.Sc and B.Tech streams"), course("B.Tech")],
    forms: [
      item("NDA & NA", "UPSC", "https://upsconline.nic.in"),
      item("CDS", "UPSC", "https://upsconline.nic.in"),
      item("AFCAT", "Indian Air Force", "https://afcat.edcil.co.in"),
      item("Agniveer", "Army, Navy and Air Force", "https://joinindianarmy.nic.in"),
      item("SSC GD Constable", "SSC", "https://ssc.gov.in"),
      item("UPSC CAPF", "UPSC", "https://upsconline.nic.in"),
      item("Indian Navy", "Ministry of Defence", "https://www.joinindiannavy.gov.in"),
      item("Agniveer Vayu", "Indian Air Force", "https://iafrecruitment.edcil.co.in"),
      item("Indian Coast Guard", "Ministry of Defence", "https://joinindiancoastguard.cdac.in"),
      item("SSC CPO", "SSC", "https://ssc.gov.in"),
      item("Delhi Police Constable", "SSC", "https://ssc.gov.in"),
      item("BSF recruitment", "Border Security Force", "https://rectt.bsf.gov.in"),
      item("CRPF recruitment", "Central Reserve Police Force", "https://rect.crpf.gov.in"),
      item("CISF recruitment", "Central Industrial Security Force", "https://cisfrectt.cisf.gov.in"),
      item("ITBP recruitment", "Indo-Tibetan Border Police", "https://recruitment.itbpolice.nic.in"),
      item("IB ACIO", "Intelligence Bureau", "https://www.mha.gov.in"),
      item("UP Police", "UP Police Recruitment Board", "https://uppbpb.gov.in"),
      item("Bihar Police", "CSBC, Bihar", "https://csbc.bihar.gov.in"),
      item("Rajasthan Police", "Rajasthan Police Department", "https://police.rajasthan.gov.in"),
    ],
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
