/**
 * Short fact sheets for the exams in the header Forms menu, keyed by the item label in categories.ts.
 * Kept brief on purpose: they summarise the usual rules, and every sheet points students to the
 * official notice, which is the final word on dates, age limits and relaxations.
 */
export interface FormDetail {
  /** What the exam is for, in one sentence. */
  about: string;
  /** Who can apply, as short points. */
  eligibility: string[];
  /** How the exam is held. */
  pattern: string;
}

/** Sheets that read the same for every state or organisation. */
const statePsc = (state: string): FormDetail => ({
  about: `${state}'s Public Service Commission, which recruits for the state civil services and many other state posts.`,
  eligibility: ["Bachelor's degree for the state civil services exam", "Age limits and residence rules set by the state"],
  pattern: "Usually a preliminary exam, a main exam and an interview; other posts have their own exams.",
});
const statePolice = (state: string): FormDetail => ({
  about: `Constable, sub-inspector and other posts in ${state}'s state police.`,
  eligibility: ["Class 10 or 12 for constables, a degree for sub-inspectors, as set in each notice", "Physical standards apply"],
  pattern: "Written exam, physical tests, document verification and a medical exam.",
});
const capf = (force: string): FormDetail => ({
  about: `Direct recruitment to ${force}: tradesmen, head constables, technical and other posts. General duty constables are recruited through SSC GD.`,
  eligibility: ["Class 10, Class 12 or ITI, depending on the post", "Physical standards apply"],
  pattern: "Written or computer-based test, physical tests, a trade test for some posts and a medical exam.",
});
const psu = (company: string, eligibility: string[], pattern: string): FormDetail => ({
  about: `Recruitment at ${company}. Each notice covers its own posts and dates.`,
  eligibility, pattern,
});

export const FORM_DETAILS: Record<string, FormDetail> = {
  // Engineering
  "JEE Main": {
    about: "National entrance exam for B.E./B.Tech and B.Arch at NITs, IIITs and other centrally funded institutes. It is also the qualifying exam for JEE Advanced.",
    eligibility: ["Class 12 passed or appearing", "Physics and Mathematics in Class 12 for B.E./B.Tech", "No age limit; up to 3 consecutive years"],
    pattern: "Computer-based test in two sessions (January and April); Physics, Chemistry and Mathematics.",
  },
  "JEE Advanced": {
    about: "Entrance exam for admission to the IITs, held once a year by one of the IITs in rotation.",
    eligibility: ["Among the top 2.5 lakh in JEE Main (B.E./B.Tech paper)", "At most 2 attempts in consecutive years", "75% in Class 12 (65% for SC/ST/PwD) or top 20 percentile for IIT admission"],
    pattern: "Two compulsory computer-based papers of 3 hours each; Physics, Chemistry and Mathematics.",
  },
  BITSAT: {
    about: "BITS Pilani's own entrance exam for its campuses at Pilani, Goa and Hyderabad.",
    eligibility: ["Class 12 with Physics, Chemistry and Mathematics", "75% aggregate in PCM with at least 60% in each subject"],
    pattern: "Computer-based test in two sessions; Physics, Chemistry, Mathematics, English and logical reasoning.",
  },
  VITEEE: {
    about: "VIT's entrance exam for B.Tech at its Vellore, Chennai, Andhra Pradesh and Bhopal campuses.",
    eligibility: ["Class 12 with Physics, Chemistry and Mathematics or Biology", "60% in those subjects (50% for SC/ST and North-East candidates)"],
    pattern: "Computer-based test; Mathematics or Biology, Physics, Chemistry, aptitude and English.",
  },
  "MHT CET": {
    about: "Maharashtra's state entrance exam for engineering, pharmacy and agriculture courses in the state.",
    eligibility: ["Class 12 with Physics, Chemistry and Mathematics or Biology", "45% in those subjects (40% for reserved categories from Maharashtra)"],
    pattern: "Computer-based test in two groups: PCM for engineering, PCB for pharmacy and agriculture.",
  },
  WBJEE: {
    about: "West Bengal's state entrance exam for engineering, technology, pharmacy and architecture.",
    eligibility: ["Class 12 with Physics and Mathematics plus Chemistry, Biology, Biotechnology or Computer Science", "45% in those subjects (40% for reserved categories)"],
    pattern: "Pen-and-paper (OMR) exam; Mathematics, Physics and Chemistry.",
  },

  // Management
  CAT: {
    about: "Entrance exam for MBA and PGP programmes at the IIMs, also accepted by over a thousand other B-schools.",
    eligibility: ["Bachelor's degree with 50% (45% for SC/ST/PwD)", "Final-year students can apply"],
    pattern: "2-hour computer-based test, usually in November; Verbal Ability, Data Interpretation & Logical Reasoning, Quantitative Ability.",
  },
  XAT: {
    about: "XLRI's entrance exam for its MBA programmes, accepted by 160+ other management institutes.",
    eligibility: ["Bachelor's degree of at least 3 years in any subject", "Final-year students can apply"],
    pattern: "Computer-based test, usually in early January; Verbal & Logical Ability, Decision Making, Quantitative Ability & Data Interpretation, General Knowledge.",
  },
  CMAT: {
    about: "National entrance exam for MBA and PGDM programmes at AICTE-approved institutes.",
    eligibility: ["Bachelor's degree in any subject", "Final-year students can apply"],
    pattern: "Computer-based test; Quantitative Techniques, Logical Reasoning, Language Comprehension, General Awareness, Innovation & Entrepreneurship.",
  },
  SNAP: {
    about: "Symbiosis International University's entrance exam for its MBA programmes, including SIBM Pune.",
    eligibility: ["Bachelor's degree with 50% (45% for SC/ST)", "Final-year students can apply"],
    pattern: "Computer-based test in December with up to 3 attempts; English, analytical & logical reasoning, quantitative ability.",
  },
  NMAT: {
    about: "GMAC's management entrance exam used by NMIMS and other B-schools in India and abroad.",
    eligibility: ["Bachelor's degree (most schools ask for 50%)", "Up to 3 attempts in a cycle"],
    pattern: "Computer-based test on a date and slot you book; Language Skills, Quantitative Skills, Logical Reasoning.",
  },
  IPMAT: {
    about: "IIM Indore's entrance exam for its 5-year Integrated Programme in Management after Class 12.",
    eligibility: ["Class 12 with 60% (55% for SC/ST/PwD)", "Upper age limit of 20 years (relaxed for SC/ST/PwD)"],
    pattern: "Computer-based test; Quantitative Ability (multiple choice and short answer) and Verbal Ability.",
  },

  // Medical
  "NEET UG": {
    about: "The single national entrance exam for MBBS, BDS, AYUSH and nursing courses across India.",
    eligibility: ["Class 12 with Physics, Chemistry, Biology and English", "50% in PCB (40% for SC/ST/OBC)", "At least 17 years old by 31 December of the admission year"],
    pattern: "Physics, Chemistry and Biology. Pen-and-paper until 2026; the government has announced a computer-based test from 2027.",
  },
  "NEET PG": {
    about: "National entrance exam for MD, MS and PG diploma seats in medicine.",
    eligibility: ["MBBS degree", "Internship completed by the cut-off date", "Permanent or provisional medical registration"],
    pattern: "Computer-based test of multiple-choice questions on the MBBS syllabus.",
  },
  "INI CET": {
    about: "Entrance exam for postgraduate medical seats at AIIMS, JIPMER, PGIMER Chandigarh and NIMHANS.",
    eligibility: ["MBBS or BDS degree", "Internship completed by the cut-off date"],
    pattern: "Computer-based test, held twice a year for the January and July sessions.",
  },
  "CMC Vellore": {
    about: "Christian Medical College's own admission test for B.Sc Nursing at Vellore and its allied health courses. CMC is a private institution; its MBBS and its Chittoor nursing seats go through NEET UG.",
    eligibility: ["Class 12 with Physics, Chemistry, Biology and English", "Marks and age rules for each course in that year's prospectus"],
    pattern: "Computer-based test; shortlisted candidates then have a practical skills assessment and an interview.",
  },

  // Law
  CLAT: {
    about: "Common entrance exam for the 5-year integrated LLB and the LLM at the National Law Universities.",
    eligibility: ["UG: Class 12 with 45% (40% for SC/ST)", "PG: LLB with 50% (45% for SC/ST)", "No upper age limit"],
    pattern: "Pen-and-paper exam; English, current affairs, legal reasoning, logical reasoning and quantitative techniques.",
  },
  AILET: {
    about: "National Law University Delhi's own entrance exam for its BA LLB, LLM and PhD programmes.",
    eligibility: ["BA LLB: Class 12 with 45%", "LLM: LLB with 50%"],
    pattern: "Pen-and-paper exam; English, current affairs & general knowledge, logical reasoning.",
  },
  "MH CET Law": {
    about: "Maharashtra's state entrance exam for the 5-year and 3-year LLB at law colleges in the state.",
    eligibility: ["5-year LLB: Class 12 with 45%", "3-year LLB: bachelor's degree with 45%"],
    pattern: "Computer-based test; legal aptitude, general knowledge, logical reasoning and English (plus maths for the 5-year course).",
  },
  SLAT: {
    about: "Symbiosis Law Admission Test, for the 5-year BA LLB and BBA LLB at the Symbiosis Law Schools. Symbiosis is a private deemed university.",
    eligibility: ["Class 12 with 45% (40% for SC/ST)", "Students appearing in Class 12 can apply"],
    pattern: "Computer-based test of 1 hour; logical, legal and analytical reasoning, reading comprehension and general knowledge.",
  },
  "LSAT India": {
    about: "LSAC no longer holds LSAT India; it was discontinued after 2024. Colleges that accepted it now use CLAT, AILET or their own tests.",
    eligibility: ["Not applicable"],
    pattern: "Not held any more.",
  },

  // Government
  "UPSC Civil Services": {
    about: "UPSC's exam for the IAS, IPS, IFS and other central civil services.",
    eligibility: ["Bachelor's degree in any subject", "Age 21 to 32 (relaxed for reserved categories)", "Limited number of attempts by category"],
    pattern: "Three stages: Preliminary exam, Main exam and personality test (interview).",
  },
  "UPSC CAPF": {
    about: "UPSC's exam for Assistant Commandants in BSF, CRPF, CISF, ITBP and SSB.",
    eligibility: ["Bachelor's degree", "Age 20 to 25 (relaxed for reserved categories)"],
    pattern: "Written papers, physical and medical standards tests, then an interview.",
  },
  "SSC CGL": {
    about: "Staff Selection Commission's exam for Group B and C posts in central ministries and departments.",
    eligibility: ["Bachelor's degree", "Age 18 to 32 depending on the post"],
    pattern: "Tier 1 and Tier 2 computer-based tests, with skill tests for some posts.",
  },
  "SSC CHSL": {
    about: "Staff Selection Commission's exam for clerk and data-entry posts (LDC, JSA, DEO) in central offices.",
    eligibility: ["Class 12 passed", "Age 18 to 27"],
    pattern: "Tier 1 computer-based test, then Tier 2 with a typing or skill test.",
  },
  "State PSC exams": {
    about: "Each state's Public Service Commission runs its own civil services exam for state administrative posts.",
    eligibility: ["Usually a bachelor's degree", "Age limits and domicile rules differ by state"],
    pattern: "Usually Preliminary exam, Main exam and interview. Check your state PSC's notice.",
  },

  // Banking
  "IBPS PO": {
    about: "Common exam for Probationary Officer posts in public sector banks.",
    eligibility: ["Bachelor's degree", "Age 20 to 30"],
    pattern: "Prelims, Mains and interview.",
  },
  "IBPS Clerk": {
    about: "Common exam for Customer Service Associate (clerk) posts in public sector banks.",
    eligibility: ["Bachelor's degree", "Age 20 to 28", "Knowledge of the state's official language"],
    pattern: "Prelims and Mains; no interview.",
  },
  "SBI PO": {
    about: "State Bank of India's recruitment exam for Probationary Officers.",
    eligibility: ["Bachelor's degree", "Age 21 to 30"],
    pattern: "Prelims, Mains, then psychometric test, group exercise and interview.",
  },
  "SBI Clerk": {
    about: "State Bank of India's recruitment exam for Junior Associates (customer support and sales).",
    eligibility: ["Bachelor's degree", "Age 20 to 28", "Knowledge of the local language"],
    pattern: "Prelims, Mains and a local language test.",
  },
  "RBI Grade B": {
    about: "Reserve Bank of India's exam for Grade B officers.",
    eligibility: ["Bachelor's degree with 60% or master's with 55% (50% for SC/ST/PwD)", "Age 21 to 30"],
    pattern: "Phase 1 and Phase 2 online exams, then an interview.",
  },
  "LIC AAO": {
    about: "Life Insurance Corporation's exam for Assistant Administrative Officers.",
    eligibility: ["Bachelor's degree", "Age 21 to 30"],
    pattern: "Prelims, Mains and interview, followed by a medical exam.",
  },

  // Teaching
  CTET: {
    about: "Central Teacher Eligibility Test for teaching Classes 1 to 8 in central government schools. The certificate is valid for life.",
    eligibility: ["Paper 1 (Classes 1–5): Class 12 with 50% and D.El.Ed (or in its final year)", "Paper 2 (Classes 6–8): bachelor's degree and B.Ed (or in its final year)"],
    pattern: "Paper 1 and Paper 2, each with multiple-choice questions; you can take one or both.",
  },
  "UGC NET": {
    about: "National exam for Assistant Professor eligibility, Junior Research Fellowship and PhD admission.",
    eligibility: ["Master's degree with 55% (50% for reserved categories)", "Four-year bachelor's with 75% is also accepted", "Upper age limit applies only to JRF"],
    pattern: "Computer-based test held twice a year; Paper 1 (teaching and research aptitude) and Paper 2 (your subject).",
  },
  "KVS recruitment": {
    about: "Kendriya Vidyalaya Sangathan's recruitment for PRT, TGT and PGT teachers and non-teaching staff.",
    eligibility: ["PRT: Class 12, D.El.Ed and CTET Paper 1", "TGT: bachelor's, B.Ed and CTET Paper 2", "PGT: master's and B.Ed"],
    pattern: "Computer-based test followed by an interview or skill test, depending on the post.",
  },
  "NVS recruitment": {
    about: "Navodaya Vidyalaya Samiti's recruitment for teachers and staff at Jawahar Navodaya Vidyalayas.",
    eligibility: ["Qualifications by post, as for KVS (degree, B.Ed and CTET where required)"],
    pattern: "Computer-based test followed by an interview or skill test, depending on the post.",
  },
  "State TET exams": {
    about: "Each state runs its own Teacher Eligibility Test for teaching posts in state schools.",
    eligibility: ["Usually D.El.Ed or B.Ed, as for CTET", "Rules differ by state"],
    pattern: "Usually Paper 1 (primary) and Paper 2 (upper primary). Check your state's notice.",
  },

  // Commerce and entrance
  "CUET UG": {
    about: "Common entrance test for undergraduate admission at central universities such as DU, BHU and JNU, and many state and private universities.",
    eligibility: ["Class 12 passed or appearing", "No age limit; subject rules set by each university"],
    pattern: "Computer-based test; choose up to 5 subjects from languages, domain subjects and the general test.",
  },
  "CA Foundation": {
    about: "The first level of the Chartered Accountancy course, run by ICAI.",
    eligibility: ["Register after Class 10", "Appear after passing Class 12"],
    pattern: "Four papers, held three times a year (January, May and September).",
  },
  CSEET: {
    about: "ICSI's entrance test for the Company Secretary course.",
    eligibility: ["Class 12 passed or appearing"],
    pattern: "Computer-based test, taken from home under remote proctoring and held several times a year.",
  },
  "CMA Foundation": {
    about: "The first level of the Cost and Management Accountancy course, run by ICMAI.",
    eligibility: ["Register after Class 10", "Appear after passing Class 12"],
    pattern: "Multiple-choice exam held twice a year (June and December).",
  },
  NPAT: {
    about: "NMIMS's entrance test for its undergraduate programmes, such as BBA, B.Com and B.Sc Finance. NMIMS is a private deemed university.",
    eligibility: ["Class 12 passed or appearing", "Minimum Class 12 marks set for each programme"],
    pattern: "Computer-based test in three sections: quantitative and numerical ability, reasoning and general intelligence, and English.",
  },
  "Christ University entrance": {
    about: "Christ (Deemed to be University)'s own admission process for its undergraduate programmes, including B.Com and BBA. Christ is a private deemed university.",
    eligibility: ["Class 12 passed or appearing", "Subject and marks rules set for each programme"],
    pattern: "Online entrance test, then a skill assessment, a micro presentation and a personal interview.",
  },
  SET: {
    about: "Symbiosis Entrance Test for undergraduate programmes such as BBA, BCA, mass communication and economics at the Symbiosis institutes. Symbiosis is a private deemed university.",
    eligibility: ["Class 12 with 50% (45% for SC/ST)", "Students appearing in Class 12 can apply"],
    pattern: "Computer-based test of 1 hour; general English, quantitative ability, general awareness and analytical reasoning.",
  },
  "CUET PG": {
    about: "Common entrance test for postgraduate admission at central and participating universities.",
    eligibility: ["Bachelor's degree, or in its final year", "Subject rules set by each university"],
    pattern: "Computer-based test in the subject of the programme you choose.",
  },
  JNVST: {
    about: "Navodaya Vidyalaya Selection Test for Class 6 (and lateral Class 9) admission at Jawahar Navodaya Vidyalayas.",
    eligibility: ["Class 6: studying in Class 5 in the same district", "Age limits set in each year's notice"],
    pattern: "Pen-and-paper test of 2 hours; mental ability, arithmetic and language.",
  },
  AISSEE: {
    about: "All India Sainik Schools Entrance Exam for Class 6 and Class 9 admission at Sainik Schools.",
    eligibility: ["Class 6: age 10 to 12 on 31 March of the admission year", "Class 9: age 13 to 15 and studying in Class 8"],
    pattern: "Pen-and-paper (OMR) exam.",
  },

  // Railways
  "RRB NTPC": {
    about: "Railway Recruitment Boards' exam for non-technical posts such as clerk, station master and goods guard.",
    eligibility: ["Class 12 for undergraduate-level posts", "Bachelor's degree for graduate-level posts", "Age limits set in each notice"],
    pattern: "CBT 1, CBT 2, then a typing or aptitude test and document verification.",
  },
  "RRB ALP": {
    about: "Railway Recruitment Boards' exam for Assistant Loco Pilots.",
    eligibility: ["Class 10 with ITI, or a diploma or degree in engineering", "Age limits set in each notice"],
    pattern: "CBT 1, CBT 2 and a computer-based aptitude test.",
  },
  "RRB JE": {
    about: "Railway Recruitment Boards' exam for Junior Engineers and related technical posts.",
    eligibility: ["Diploma or degree in engineering", "Age limits set in each notice"],
    pattern: "CBT 1 and CBT 2, then document verification.",
  },
  "RRB Group D": {
    about: "Railway Recruitment Boards' exam for Level 1 posts such as track maintainer and helper.",
    eligibility: ["Class 10 or ITI", "Age 18 to 33 (relaxed for reserved categories)"],
    pattern: "Computer-based test, physical efficiency test and document verification.",
  },
  GATE: {
    about: "Graduate Aptitude Test in Engineering for M.Tech and PhD admissions and PSU recruitment. GATE 2027 is organised by IIT Madras.",
    eligibility: ["In the third year or higher of a bachelor's degree, or a graduate", "Engineering, technology, architecture, science, commerce or arts", "No age limit"],
    pattern: "Computer-based test; pick one or two of 30 papers. The score is valid for 3 years.",
  },

  // Defence
  "NDA & NA": {
    about: "UPSC's exam for the Army, Navy and Air Force wings of the National Defence Academy and the Indian Naval Academy.",
    eligibility: ["Unmarried, aged about 16.5 to 19.5", "Class 12 (Physics and Mathematics for Air Force and Navy)", "Open to men and women"],
    pattern: "Held twice a year: written exam (Mathematics and General Ability), then SSB interview.",
  },
  CDS: {
    about: "UPSC's Combined Defence Services exam for IMA, the Indian Naval Academy, the Air Force Academy and OTA.",
    eligibility: ["Bachelor's degree (engineering for the Naval Academy; physics and maths for the Air Force Academy)", "Unmarried; age limits by academy, roughly 19 to 25"],
    pattern: "Held twice a year: written exam, then SSB interview.",
  },
  AFCAT: {
    about: "Indian Air Force's exam for officers in the flying and ground duty branches.",
    eligibility: ["Bachelor's degree (Physics and Mathematics in Class 12 for flying)", "Age 20 to 24 for flying, 20 to 26 for ground duty"],
    pattern: "Held twice a year: online test, then the Air Force Selection Board.",
  },
  Agniveer: {
    about: "Four-year service in the Army, Navy or Air Force under the Agnipath scheme. Each service has its own portal; this link is the Army's.",
    eligibility: ["Age 17.5 to 21", "Class 10 or 12, depending on the trade"],
    pattern: "Online common entrance exam, physical fitness test and medical exam.",
  },
  "SSC GD Constable": {
    about: "Staff Selection Commission's exam for constables in BSF, CISF, CRPF, ITBP, SSB and Riflemen in Assam Rifles.",
    eligibility: ["Class 10 passed", "Age 18 to 23 (relaxed for reserved categories)"],
    pattern: "Computer-based test, physical efficiency and standard tests, and a medical exam.",
  },

  // Engineering: state and private exams
  KCET: {
    about: "Karnataka's state entrance exam for engineering, pharmacy, agriculture and other professional courses in the state.",
    eligibility: ["Class 12 passed or appearing, with the subjects your course needs", "Karnataka study or residence rules apply to government-quota seats"],
    pattern: "Multiple-choice exam; Physics, Chemistry, and Mathematics or Biology.",
  },
  "TG EAPCET": {
    about: "Telangana's state entrance exam for engineering, agriculture and pharmacy courses.",
    eligibility: ["Class 12 (Intermediate) passed or appearing", "Separate streams for engineering, and for agriculture and pharmacy"],
    pattern: "Computer-based test; Physics, Chemistry, and Mathematics or Biology.",
  },
  "AP EAPCET": {
    about: "Andhra Pradesh's state entrance exam for engineering, agriculture and pharmacy courses.",
    eligibility: ["Class 12 (Intermediate) passed or appearing", "Separate streams for engineering, and for agriculture and pharmacy"],
    pattern: "Computer-based test; Physics, Chemistry, and Mathematics or Biology.",
  },
  KEAM: {
    about: "Kerala's common application and entrance exam for engineering and pharmacy. Architecture and medical courses use the same application, with NATA or NEET scores.",
    eligibility: ["Class 12 passed or appearing, with the subjects your course needs", "Kerala residence rules apply to most government seats"],
    pattern: "Multiple-choice exam; Mathematics, Physics and Chemistry for engineering.",
  },
  GUJCET: {
    about: "Gujarat's state entrance exam for engineering and pharmacy degree courses.",
    eligibility: ["Class 12 science stream, passed or appearing"],
    pattern: "Multiple-choice exam; Physics, Chemistry, and Mathematics or Biology.",
  },
  OJEE: {
    about: "Odisha's entrance exam for courses such as B.Pharm, MBA, MCA, M.Tech and lateral-entry B.Tech. Regular B.Tech seats mainly use JEE Main ranks.",
    eligibility: ["Depends on the course: Class 12, diploma or bachelor's degree"],
    pattern: "Computer-based test, with a separate paper for each course.",
  },
  BCECE: {
    about: "Bihar's state entrance exam for agriculture, pharmacy and other professional degree courses.",
    eligibility: ["Class 12 with the subjects your course needs", "Bihar residence rules apply"],
    pattern: "Multiple-choice exam in science subjects.",
  },
  "CUSAT CAT": {
    about: "Entrance test for B.Tech and other programmes at CUSAT, a state university in Kochi.",
    eligibility: ["B.Tech: Class 12 with Physics, Chemistry and Mathematics", "Other programmes have their own rules"],
    pattern: "Computer-based test; the paper depends on the programme.",
  },
  "IPU CET": {
    about: "Guru Gobind Singh Indraprastha University's own entrance tests for many of its programmes. Its B.Tech seats use JEE Main.",
    eligibility: ["Depends on the programme: Class 12 or a bachelor's degree"],
    pattern: "Multiple-choice test, with a separate paper for each programme.",
  },
  NATA: {
    about: "National aptitude test for admission to B.Arch courses.",
    eligibility: ["Class 12 passed or appearing, with the subjects set by the Council of Architecture"],
    pattern: "Drawing and design questions plus a computer-based aptitude test; held more than once a year.",
  },
  TNEA: {
    about: "The single application for B.E. and B.Tech seats in Tamil Nadu. There is no entrance exam.",
    eligibility: ["Class 12 with Physics, Chemistry and Mathematics"],
    pattern: "No exam: ranks are based on Class 12 marks, followed by online counselling.",
  },
  JEECUP: {
    about: "Uttar Pradesh's entrance exam for polytechnic diploma courses.",
    eligibility: ["Class 10 for engineering diplomas", "Class 12 or higher for some courses, such as pharmacy"],
    pattern: "Computer-based test of multiple-choice questions.",
  },
  "COMEDK UGET": {
    about: "Entrance exam for engineering seats at private colleges in Karnataka.",
    eligibility: ["Class 12 with Physics, Chemistry and Mathematics", "Open to students from all states"],
    pattern: "Computer-based test of 3 hours; Physics, Chemistry and Mathematics.",
  },
  SRMJEEE: {
    about: "SRM's own entrance exam for B.Tech at its campuses. SRM is a private deemed university.",
    eligibility: ["Class 12 with Physics, Chemistry and Mathematics (Biology for some courses)"],
    pattern: "Online test, held in more than one phase.",
  },
  MET: {
    about: "Manipal Entrance Test, for B.Tech and some other programmes. Manipal is a private deemed university.",
    eligibility: ["B.Tech: Class 12 with Physics, Chemistry and Mathematics and English"],
    pattern: "Computer-based test; Physics, Chemistry, Mathematics, English and aptitude for B.Tech.",
  },
  AEEE: {
    about: "Amrita's own entrance exam for B.Tech at its campuses. Amrita is a private deemed university.",
    eligibility: ["Class 12 with Physics, Chemistry and Mathematics"],
    pattern: "Computer-based test; Mathematics, Physics, Chemistry, English and aptitude.",
  },
  KIITEE: {
    about: "KIIT's own entrance exam for B.Tech and other programmes. KIIT is a private deemed university.",
    eligibility: ["B.Tech: Class 12 with Physics, Chemistry and Mathematics", "Other programmes have their own rules"],
    pattern: "Computer-based test; the paper depends on the programme.",
  },
  LPUNEST: {
    about: "LPU's entrance and scholarship test for B.Tech and many other programmes. LPU is a private university.",
    eligibility: ["Depends on the programme: Class 12 or a bachelor's degree"],
    pattern: "Online test; the paper depends on the programme.",
  },
  SITEEE: {
    about: "Symbiosis's entrance exam for B.Tech at its engineering institutes. Symbiosis is a private deemed university.",
    eligibility: ["Class 12 with Physics, Chemistry and Mathematics"],
    pattern: "Computer-based test of 1 hour; Physics, Chemistry and Mathematics.",
  },
  UPESEAT: {
    about: "UPES's engineering aptitude test for B.Tech. UPES is a private university.",
    eligibility: ["Class 12 with Physics, Chemistry and Mathematics"],
    pattern: "Online test of multiple-choice questions.",
  },
  PESSAT: {
    about: "PES University's own entrance test for B.Tech and other programmes. PES is a private university.",
    eligibility: ["B.Tech: Class 12 with Physics, Chemistry and Mathematics", "Other programmes have their own rules"],
    pattern: "Computer-based test; the paper depends on the programme.",
  },

  // Management: state and private exams
  "MAH MBA CET": {
    about: "Maharashtra's state entrance exam for MBA and MMS courses in the state.",
    eligibility: ["Bachelor's degree, or in its final year"],
    pattern: "Computer-based test; logical and abstract reasoning, quantitative aptitude and verbal ability.",
  },
  "MAH BBA/BCA CET": {
    about: "Maharashtra's state entrance exam for BBA, BCA, BMS and BBM courses in the state.",
    eligibility: ["Class 12 passed or appearing"],
    pattern: "Computer-based test; English, reasoning, general knowledge and computer basics.",
  },
  TANCET: {
    about: "Tamil Nadu's common entrance test for MBA and MCA courses in the state.",
    eligibility: ["Bachelor's degree, or in its final year"],
    pattern: "Multiple-choice test, with separate papers for MBA and MCA.",
  },
  "TG ICET": {
    about: "Telangana's state entrance exam for MBA and MCA courses.",
    eligibility: ["Bachelor's degree, or in its final year"],
    pattern: "Computer-based test; analytical, mathematical and communication ability.",
  },
  "AP ICET": {
    about: "Andhra Pradesh's state entrance exam for MBA and MCA courses.",
    eligibility: ["Bachelor's degree, or in its final year"],
    pattern: "Computer-based test; analytical, mathematical and communication ability.",
  },
  "KMAT Kerala": {
    about: "Kerala's entrance test for MBA courses in the state.",
    eligibility: ["Bachelor's degree, or in its final year"],
    pattern: "Computer-based test; English, quantitative aptitude, reasoning and general knowledge.",
  },
  "Karnataka PGCET": {
    about: "Karnataka's entrance test for MBA, MCA, M.E. and M.Tech courses in the state.",
    eligibility: ["Bachelor's degree in the field your course needs"],
    pattern: "Multiple-choice test, with a separate paper for each course.",
  },
  JIPMAT: {
    about: "Entrance test for the 5-year Integrated Programme in Management at IIM Bodh Gaya and IIM Jammu.",
    eligibility: ["Class 12 passed or appearing"],
    pattern: "Computer-based test; quantitative aptitude, data interpretation and logical reasoning, and English.",
  },
  "IPMAT Rohtak": {
    about: "IIM Rohtak's own test for its 5-year Integrated Programme in Management, separate from IIM Indore's IPMAT.",
    eligibility: ["Class 12 passed or appearing", "Minimum Class 10 and 12 marks set by IIM Rohtak"],
    pattern: "Computer-based test, followed by a personal interview.",
  },
  MAT: {
    about: "Management Aptitude Test, accepted by many private business schools for MBA and PGDM.",
    eligibility: ["Bachelor's degree in any subject, or in its final year"],
    pattern: "Held several times a year, on paper or on a computer.",
  },
  ATMA: {
    about: "AIMS Test for Management Admissions, accepted by private business schools for MBA, PGDM and MCA.",
    eligibility: ["Bachelor's degree, or in its final year"],
    pattern: "Online test held several times a year; verbal, quantitative and analytical reasoning.",
  },
  GMAT: {
    about: "International test for MBA programmes abroad, also used by some Indian business schools, mostly for experienced candidates.",
    eligibility: ["Open to all; 18 or older without parental consent"],
    pattern: "Computer-based test, at a centre or online, on most days of the year.",
  },
  MICAT: {
    about: "MICA's own test for its postgraduate programmes in marketing and communication. MICA is a private institute.",
    eligibility: ["Bachelor's degree, or in its final year", "A CAT, XAT or GMAT score is usually needed too"],
    pattern: "Online test, followed by a group exercise and an interview.",
  },
  IBSAT: {
    about: "Entrance test for MBA and PGPM programmes at the ICFAI Business School campuses, which are private.",
    eligibility: ["Bachelor's degree, or in its final year"],
    pattern: "Computer-based test, followed by a selection round.",
  },

  // Medical: postgraduate, nursing and allied health
  "NEET MDS": {
    about: "National entrance exam for Master of Dental Surgery (MDS) seats.",
    eligibility: ["BDS degree", "Internship completed by the cut-off date", "Dental council registration"],
    pattern: "Computer-based test of multiple-choice questions on the BDS syllabus.",
  },
  "NEET SS": {
    about: "National entrance exam for super-speciality courses such as DM and MCh.",
    eligibility: ["MD, MS or DNB in a qualifying speciality"],
    pattern: "Computer-based test of multiple-choice questions in the candidate's speciality group.",
  },
  FMGE: {
    about: "Screening test that Indian students with a medical degree from abroad must pass to practise in India.",
    eligibility: ["Indian citizen or OCI", "Recognised medical degree from outside India"],
    pattern: "Computer-based test of multiple-choice questions, held twice a year.",
  },
  GPAT: {
    about: "National aptitude test for M.Pharm admission.",
    eligibility: ["B.Pharm degree, or in its final year"],
    pattern: "Computer-based test of 3 hours on pharmacy subjects.",
  },
  AIAPGET: {
    about: "National entrance exam for postgraduate seats in Ayurveda, Homoeopathy, Siddha and Unani.",
    eligibility: ["BAMS, BHMS, BSMS or BUMS degree", "Internship completed by the cut-off date"],
    pattern: "Computer-based test of multiple-choice questions.",
  },
  "DNB PDCET": {
    about: "Entrance test for DNB seats open to doctors who already hold a postgraduate diploma.",
    eligibility: ["Recognised postgraduate medical diploma in the same speciality"],
    pattern: "Computer-based test of multiple-choice questions.",
  },
  "AIIMS B.Sc Nursing": {
    about: "AIIMS's own entrance exam for B.Sc (Hons) Nursing and Post-Basic Nursing.",
    eligibility: ["B.Sc (Hons): Class 12 with Physics, Chemistry, Biology and English", "Post-Basic: nursing diploma and registration"],
    pattern: "Computer-based test of multiple-choice questions.",
  },
  "AIIMS Paramedical": {
    about: "AIIMS's entrance exam for its B.Sc paramedical and allied health courses.",
    eligibility: ["Class 12 with Physics, Chemistry, and Biology or Mathematics"],
    pattern: "Computer-based test of multiple-choice questions.",
  },
  "AIIMS NORCET": {
    about: "Common recruitment test for nursing officers at the AIIMS hospitals.",
    eligibility: ["B.Sc Nursing, or a GNM diploma with experience", "Registered nurse and midwife"],
    pattern: "Two stages: a preliminary and a main computer-based test.",
  },
  "PGIMER courses": {
    about: "PGIMER Chandigarh's own entrance tests for nursing, paramedical and other courses.",
    eligibility: ["Depends on the course; see the prospectus"],
    pattern: "Computer-based test, with a separate paper for each course.",
  },

  // Law: state, professional and private exams
  "TG LAWCET": {
    about: "Telangana's state entrance exam for the 3-year and 5-year LLB.",
    eligibility: ["5-year LLB: Class 12", "3-year LLB: bachelor's degree"],
    pattern: "Computer-based test; general knowledge, current affairs and aptitude for law.",
  },
  "AP LAWCET": {
    about: "Andhra Pradesh's state entrance exam for the 3-year and 5-year LLB.",
    eligibility: ["5-year LLB: Class 12", "3-year LLB: bachelor's degree"],
    pattern: "Computer-based test; general knowledge, current affairs and aptitude for law.",
  },
  KLEE: {
    about: "Kerala Law Entrance Exam, for the 3-year and 5-year LLB in the state.",
    eligibility: ["5-year LLB: Class 12", "3-year LLB: bachelor's degree"],
    pattern: "Computer-based test; English, general knowledge, aptitude and legal aptitude.",
  },
  AIBE: {
    about: "All India Bar Examination: law graduates must pass it to get the certificate of practice.",
    eligibility: ["LLB degree", "Enrolled as an advocate with a state bar council"],
    pattern: "Pen-and-paper exam of 100 multiple-choice questions.",
  },
  "State judicial services": {
    about: "Exams for civil judges in each state, held by the state's high court or public service commission.",
    eligibility: ["LLB degree", "Age and practice rules set by each state"],
    pattern: "Usually a preliminary exam, a main exam and an interview.",
  },
  NLAT: {
    about: "NMIMS's law aptitude test for the 5-year BA LLB and BBA LLB, also called NMIMS LAT. NMIMS is a private deemed university.",
    eligibility: ["Class 12 passed or appearing", "Minimum Class 12 marks set by NMIMS"],
    pattern: "Computer-based test of multiple-choice questions.",
  },
  ULSAT: {
    about: "UPES's law studies aptitude test for its integrated LLB programmes. UPES is a private university.",
    eligibility: ["Class 12 passed or appearing"],
    pattern: "Online test; English, general knowledge, legal aptitude and reasoning.",
  },

  // Government: central and state recruitment
  "UPSC ESE": {
    about: "Engineering Services Examination, for engineering posts in central government departments.",
    eligibility: ["Engineering degree or equivalent", "Age limits set in each year's notice"],
    pattern: "Preliminary exam, main exam and a personality test.",
  },
  "UPSC IFoS": {
    about: "Indian Forest Service exam. Candidates first clear the Civil Services preliminary exam.",
    eligibility: ["Bachelor's degree in a listed science, agriculture, forestry or engineering subject"],
    pattern: "Civil Services prelims, then a separate main exam and an interview.",
  },
  "UPSC CMS": {
    about: "Combined Medical Services exam, for doctors in central government services.",
    eligibility: ["MBBS degree, or in its final year"],
    pattern: "Computer-based test of two papers, then a personality test.",
  },
  "UPSC IES/ISS": {
    about: "Exam for the Indian Economic Service and the Indian Statistical Service.",
    eligibility: ["IES: postgraduate degree in economics or a related subject", "ISS: degree with statistics or a related subject"],
    pattern: "Written papers, then an interview.",
  },
  "UPSC EPFO": {
    about: "Recruitment of enforcement officers, accounts officers and assistant commissioners for the provident fund office.",
    eligibility: ["Bachelor's degree"],
    pattern: "Recruitment test and an interview; held only when posts are notified.",
  },
  "SSC MTS": {
    about: "Multi-tasking staff and havildar posts in central government offices.",
    eligibility: ["Class 10 passed", "Age limits set in each year's notice"],
    pattern: "Computer-based test; a physical test for havildar posts.",
  },
  "SSC JE": {
    about: "Junior engineer posts (civil, mechanical and electrical) in central government departments.",
    eligibility: ["Diploma or degree in engineering"],
    pattern: "Two computer-based papers.",
  },
  "SSC Stenographer": {
    about: "Stenographer Grade C and D posts in central government offices.",
    eligibility: ["Class 12 passed", "Stenography skill"],
    pattern: "Computer-based test, then a stenography skill test.",
  },
  "SSC Selection Post": {
    about: "Various central government posts filled through one notification.",
    eligibility: ["Class 10, Class 12 or a degree, depending on the post"],
    pattern: "Computer-based test, with separate papers for each education level.",
  },
  UPPSC: statePsc("Uttar Pradesh"),
  BPSC: statePsc("Bihar"),
  MPSC: statePsc("Maharashtra"),
  RPSC: statePsc("Rajasthan"),
  MPPSC: statePsc("Madhya Pradesh"),
  TNPSC: statePsc("Tamil Nadu"),
  KPSC: statePsc("Karnataka"),
  WBPSC: statePsc("West Bengal"),
  GPSC: statePsc("Gujarat"),
  "Kerala PSC": statePsc("Kerala"),
  TGPSC: statePsc("Telangana"),
  APPSC: statePsc("Andhra Pradesh"),
  HPSC: statePsc("Haryana"),
  PPSC: statePsc("Punjab"),
  OPSC: statePsc("Odisha"),
  JPSC: statePsc("Jharkhand"),
  CGPSC: statePsc("Chhattisgarh"),
  UKPSC: statePsc("Uttarakhand"),
  "UPSSSC PET": {
    about: "Preliminary Eligibility Test: the first step for most Group C posts in Uttar Pradesh.",
    eligibility: ["Class 10 passed", "Age limits set in each notice"],
    pattern: "One multiple-choice paper; the score is then used to apply for later exams.",
  },
  "RSSB CET": {
    about: "Rajasthan's common eligibility test for many state posts.",
    eligibility: ["Class 12 or a bachelor's degree, depending on the level"],
    pattern: "Multiple-choice exam, with separate tests for each education level.",
  },
  "HSSC CET": {
    about: "Haryana's common eligibility test for Group C and Group D state posts.",
    eligibility: ["Class 10 or higher, depending on the post"],
    pattern: "Multiple-choice exam; the score is then used to apply for posts.",
  },
  DSSSB: {
    about: "Recruitment for Delhi government departments, including teachers, clerks and technical staff.",
    eligibility: ["Depends on the post: Class 10 up to a postgraduate degree"],
    pattern: "Computer-based test in one or two tiers, with a skill test for some posts.",
  },
  BSSC: {
    about: "Bihar Staff Selection Commission's exams for state government posts.",
    eligibility: ["Class 12 or a bachelor's degree, depending on the post"],
    pattern: "Preliminary and main exams for most posts.",
  },
  "India Post GDS": {
    about: "Gramin Dak Sevak posts at rural post offices. There is no exam.",
    eligibility: ["Class 10 passed with Mathematics and English", "Knowledge of the local language"],
    pattern: "No exam: selection is by merit on Class 10 marks.",
  },
  "FCI recruitment": {
    about: "Recruitment of managers and assistants at the Food Corporation of India.",
    eligibility: ["Bachelor's degree for most posts"],
    pattern: "Computer-based test in one or two phases; held when posts are notified.",
  },
  "ESIC recruitment": {
    about: "Recruitment of office, nursing and medical staff at ESIC offices and hospitals.",
    eligibility: ["Depends on the post"],
    pattern: "Written exam, with a skill test or interview for some posts.",
  },

  // Banking and insurance: more recruitment exams
  "IBPS SO": {
    about: "Specialist officer posts, such as IT, law, HR and marketing, at public sector banks.",
    eligibility: ["Degree in the field of the post"],
    pattern: "Online preliminary and main exams, then an interview.",
  },
  "IBPS RRB PO": {
    about: "Officer posts at regional rural banks.",
    eligibility: ["Bachelor's degree", "Knowledge of the local language"],
    pattern: "Online preliminary exam, main exam and an interview for Scale I.",
  },
  "IBPS RRB Clerk": {
    about: "Office assistant posts at regional rural banks.",
    eligibility: ["Bachelor's degree", "Knowledge of the local language"],
    pattern: "Online preliminary and main exams; no interview.",
  },
  "SBI SO": {
    about: "Specialist officer posts at State Bank of India.",
    eligibility: ["Degree and experience in the field of the post"],
    pattern: "Online test or shortlisting, then an interview, depending on the post.",
  },
  "RBI Assistant": {
    about: "Assistant posts at Reserve Bank of India offices.",
    eligibility: ["Bachelor's degree", "Knowledge of the local language"],
    pattern: "Online preliminary and main exams, then a language test.",
  },
  "NABARD Grade A": {
    about: "Assistant manager posts at the National Bank for Agriculture and Rural Development.",
    eligibility: ["Bachelor's or postgraduate degree, depending on the stream"],
    pattern: "Online preliminary exam, main exam and an interview.",
  },
  "SIDBI Grade A": {
    about: "Assistant manager posts at the Small Industries Development Bank of India.",
    eligibility: ["Degree in a listed subject; some posts need experience"],
    pattern: "Online exam and an interview.",
  },
  "SEBI Grade A": {
    about: "Assistant manager posts at the Securities and Exchange Board of India.",
    eligibility: ["Postgraduate degree, law degree, engineering degree or CA/CS/CFA/CMA, depending on the stream"],
    pattern: "Two online phases, then an interview.",
  },
  "LIC ADO": {
    about: "Apprentice development officer posts at Life Insurance Corporation of India.",
    eligibility: ["Bachelor's degree"],
    pattern: "Online preliminary and main exams, then an interview.",
  },
  "NIACL AO": {
    about: "Administrative officer posts at New India Assurance, a public sector insurer.",
    eligibility: ["Bachelor's or postgraduate degree, depending on the post"],
    pattern: "Online preliminary and main exams, then an interview.",
  },
  "UIIC AO": {
    about: "Administrative officer posts at United India Insurance, a public sector insurer.",
    eligibility: ["Bachelor's or postgraduate degree, depending on the post"],
    pattern: "Online exam and an interview.",
  },
  "IRDAI Assistant Manager": {
    about: "Assistant manager posts at the insurance regulator.",
    eligibility: ["Degree in the field of the stream"],
    pattern: "Online preliminary exam, descriptive main exam and an interview.",
  },
  "JAIIB / CAIIB": {
    about: "Professional exams for people already working in banks.",
    eligibility: ["Member of IIBF, working in a bank or financial institution", "CAIIB: after passing JAIIB"],
    pattern: "Online multiple-choice papers, held twice a year.",
  },

  // Teaching: eligibility, recruitment and B.Ed exams
  "CSIR NET": {
    about: "National test in science subjects for research fellowships, assistant professor posts and PhD admission.",
    eligibility: ["Master's degree in a listed science subject, or in its final year"],
    pattern: "Computer-based test, held twice a year, with a separate paper for each subject.",
  },
  NCET: {
    about: "National entrance test for the 4-year Integrated Teacher Education Programme (BA-B.Ed, B.Sc-B.Ed or B.Com-B.Ed).",
    eligibility: ["Class 12 passed or appearing"],
    pattern: "Computer-based test; languages, domain subjects, general test and teaching aptitude.",
  },
  "RIE CEE": {
    about: "Common entrance exam for teacher education courses at NCERT's Regional Institutes of Education.",
    eligibility: ["Class 12 or a bachelor's degree, depending on the course"],
    pattern: "Multiple-choice test; language, teaching aptitude and reasoning.",
  },
  "EMRS recruitment": {
    about: "Teaching and non-teaching posts at Eklavya Model Residential Schools.",
    eligibility: ["Degree and B.Ed for teaching posts", "CTET or state TET for some posts"],
    pattern: "Written exam, with a skill test or interview for some posts.",
  },
  UPTET: {
    about: "Uttar Pradesh's teacher eligibility test for Classes 1 to 8.",
    eligibility: ["Class 12 or a degree, with a teaching qualification such as D.El.Ed or B.Ed"],
    pattern: "Multiple-choice exam; Paper 1 for Classes 1 to 5, Paper 2 for Classes 6 to 8.",
  },
  REET: {
    about: "Rajasthan's teacher eligibility exam for Classes 1 to 8.",
    eligibility: ["Class 12 or a degree, with a teaching qualification such as D.El.Ed or B.Ed"],
    pattern: "Multiple-choice exam; Level 1 for Classes 1 to 5, Level 2 for Classes 6 to 8.",
  },
  HTET: {
    about: "Haryana's teacher eligibility test for primary, graduate and postgraduate teachers.",
    eligibility: ["Degree and teaching qualification for the level you choose"],
    pattern: "Multiple-choice exam at three levels.",
  },
  "MAHA TET": {
    about: "Maharashtra's teacher eligibility test for Classes 1 to 8.",
    eligibility: ["Class 12 or a degree, with a teaching qualification such as D.El.Ed or B.Ed"],
    pattern: "Multiple-choice exam; Paper 1 for Classes 1 to 5, Paper 2 for Classes 6 to 8.",
  },
  TNTET: {
    about: "Tamil Nadu's teacher eligibility test for Classes 1 to 8.",
    eligibility: ["Class 12 or a degree, with a teaching qualification such as D.El.Ed or B.Ed"],
    pattern: "Multiple-choice exam; Paper 1 for Classes 1 to 5, Paper 2 for Classes 6 to 8.",
  },
  "TG TET": {
    about: "Telangana's teacher eligibility test for Classes 1 to 8.",
    eligibility: ["Class 12 or a degree, with a teaching qualification such as D.El.Ed or B.Ed"],
    pattern: "Computer-based test; Paper 1 for Classes 1 to 5, Paper 2 for Classes 6 to 8.",
  },
  "BPSC TRE": {
    about: "Bihar's teacher recruitment exam for government schools.",
    eligibility: ["Degree and teaching qualification for the level", "CTET or Bihar's own eligibility test"],
    pattern: "Multiple-choice exam; held when posts are notified.",
  },
  "MAH B.Ed CET": {
    about: "Maharashtra's entrance exam for the 2-year B.Ed.",
    eligibility: ["Bachelor's degree, or in its final year"],
    pattern: "Computer-based test; reasoning, general knowledge and teaching aptitude.",
  },
  "TG EDCET": {
    about: "Telangana's entrance exam for the 2-year B.Ed.",
    eligibility: ["Bachelor's degree, or in its final year"],
    pattern: "Computer-based test; subject knowledge, teaching aptitude, English and general knowledge.",
  },
  "AP EDCET": {
    about: "Andhra Pradesh's entrance exam for the 2-year B.Ed.",
    eligibility: ["Bachelor's degree, or in its final year"],
    pattern: "Computer-based test; English, teaching aptitude and the chosen subject.",
  },
  "AWES OST": {
    about: "Online screening test for teachers at Army Public Schools, which a society runs rather than the government.",
    eligibility: ["Degree and B.Ed or D.El.Ed for the level"],
    pattern: "Online screening test, then an interview and a teaching-skills round at the school.",
  },

  // Commerce: professional levels and international qualifications
  "CA Intermediate": {
    about: "The second level of the Chartered Accountancy course.",
    eligibility: ["CA Foundation passed, or direct entry for eligible graduates", "Study period completed after registration"],
    pattern: "Six papers in two groups.",
  },
  "CA Final": {
    about: "The last level of the Chartered Accountancy course.",
    eligibility: ["Both groups of CA Intermediate passed", "Practical training rules met"],
    pattern: "Six papers in two groups.",
  },
  "CS Executive": {
    about: "The second stage of the Company Secretary course.",
    eligibility: ["CSEET passed or exempted", "Registered before the cut-off date"],
    pattern: "Papers in two groups, held twice a year (June and December).",
  },
  "CS Professional": {
    about: "The last stage of the Company Secretary course.",
    eligibility: ["CS Executive passed"],
    pattern: "Papers in two groups, held twice a year (June and December).",
  },
  "CMA Intermediate": {
    about: "The second level of the Cost and Management Accountancy course.",
    eligibility: ["CMA Foundation passed, or direct entry for eligible graduates"],
    pattern: "Eight papers in two groups, held twice a year (June and December).",
  },
  "CMA Final": {
    about: "The last level of the Cost and Management Accountancy course.",
    eligibility: ["CMA Intermediate passed"],
    pattern: "Eight papers in two groups, held twice a year (June and December).",
  },
  ACET: {
    about: "Actuarial common entrance test: the first step to becoming an actuary in India.",
    eligibility: ["Class 12 passed or appearing, with English and Mathematics or Statistics"],
    pattern: "Online multiple-choice test; mathematics, statistics, data interpretation, English and reasoning.",
  },
  "NISM certification": {
    about: "Certification exams needed for many jobs in mutual funds, broking and the securities market.",
    eligibility: ["Open to all for most exams"],
    pattern: "Computer-based test at a centre, available through the year.",
  },
  ACCA: {
    about: "International accountancy qualification from a private professional body.",
    eligibility: ["Class 12 with the required marks; graduates may get exemptions"],
    pattern: "Up to 13 papers, with several exam sessions each year.",
  },
  "US CMA": {
    about: "International management accounting qualification from a private professional body. It is separate from ICMAI's CMA.",
    eligibility: ["Bachelor's degree and work experience to be certified", "Students can sit the exam first"],
    pattern: "Two computer-based parts, held in three windows a year.",
  },
  CFA: {
    about: "International qualification for investment and finance careers, from a private professional body.",
    eligibility: ["Bachelor's degree, or near the end of one, or work experience"],
    pattern: "Three levels, all computer-based.",
  },

  // Entrance: design, science, open learning and schools
  NIFTEE: {
    about: "Entrance exam for fashion design, technology and management courses at the NIFT campuses.",
    eligibility: ["B.Des: Class 12", "Master's courses: a bachelor's degree"],
    pattern: "Written aptitude tests, with a situation test or interview for some courses.",
  },
  "NID DAT": {
    about: "Design Aptitude Test for B.Des and M.Des at the National Institutes of Design.",
    eligibility: ["B.Des: Class 12 passed or appearing", "M.Des: a bachelor's degree or eligible diploma"],
    pattern: "Two stages: a preliminary test, then a main studio test.",
  },
  UCEED: {
    about: "Entrance exam for B.Des at the IITs and other institutes.",
    eligibility: ["Class 12 in any stream, passed or appearing", "At most 2 attempts in consecutive years"],
    pattern: "One exam of 3 hours with a computer-based part and a drawing part.",
  },
  CEED: {
    about: "Entrance exam for M.Des and design PhD programmes at the IITs, IISc and other institutes.",
    eligibility: ["Degree or diploma of at least 3 years after Class 12"],
    pattern: "One exam of 3 hours with a computer-based part and a design part.",
  },
  "NCHM JEE": {
    about: "Entrance exam for B.Sc Hospitality and Hotel Administration at the Institutes of Hotel Management.",
    eligibility: ["Class 12 passed or appearing, with English"],
    pattern: "Computer-based test; aptitude, reasoning, general knowledge, English and service aptitude.",
  },
  "IIT JAM": {
    about: "Entrance exam for M.Sc and other postgraduate science courses at the IITs.",
    eligibility: ["Bachelor's degree, or in its final year"],
    pattern: "Computer-based test of 3 hours in seven subjects.",
  },
  "IISER IAT": {
    about: "IISER Aptitude Test for the BS-MS and BS programmes at the IISERs.",
    eligibility: ["Class 12 science stream, passed this year or last year"],
    pattern: "Computer-based test of 3 hours; Biology, Chemistry, Mathematics and Physics.",
  },
  NEST: {
    about: "Entrance exam for the 5-year integrated M.Sc at NISER Bhubaneswar and UM-DAE CEBS Mumbai.",
    eligibility: ["Class 12 science stream, passed or appearing"],
    pattern: "Computer-based test; Biology, Chemistry, Mathematics and Physics.",
  },
  "ISI admission": {
    about: "Admission tests for B.Stat, B.Math, master's and research programmes at ISI.",
    eligibility: ["B.Stat and B.Math: Class 12 with Mathematics and English", "Other programmes: a relevant degree"],
    pattern: "Written test, with an interview for some programmes.",
  },
  "CMI entrance": {
    about: "Entrance exam for mathematics, computer science and physics programmes at CMI.",
    eligibility: ["B.Sc: Class 12 or equivalent", "Master's: a relevant bachelor's degree"],
    pattern: "Written exam, with a separate paper for each programme.",
  },
  NIMCET: {
    about: "Common entrance test for MCA at the National Institutes of Technology.",
    eligibility: ["Bachelor's degree with Mathematics or Statistics"],
    pattern: "Computer-based test; mathematics, reasoning, computer awareness and English.",
  },
  "ICAR AIEEA PG": {
    about: "Entrance exam for master's courses at agricultural universities. Undergraduate seats use CUET UG.",
    eligibility: ["Bachelor's degree in agriculture or a related subject"],
    pattern: "Computer-based test in the chosen subject group.",
  },
  "AMU entrance": {
    about: "Aligarh Muslim University's own admission tests for school, undergraduate and postgraduate courses.",
    eligibility: ["Depends on the course"],
    pattern: "Written test, with a separate paper for each course; some courses use CUET.",
  },
  "JMI entrance": {
    about: "Jamia Millia Islamia's own admission tests for school, undergraduate and postgraduate courses.",
    eligibility: ["Depends on the course"],
    pattern: "Written test, with a separate paper for each course; some courses use CUET.",
  },
  "IGNOU admission": {
    about: "Admission to distance and online degree, diploma and certificate courses at IGNOU.",
    eligibility: ["Depends on the course; Class 12 for most bachelor's degrees"],
    pattern: "No entrance exam for most courses; two admission cycles a year (January and July).",
  },
  "NIOS admission": {
    about: "Admission to Class 10 and Class 12 through the National Institute of Open Schooling.",
    eligibility: ["Class 10: age 14 or above", "Class 12: Class 10 passed"],
    pattern: "No entrance exam; public exams are held twice a year.",
  },
  "RMS CET": {
    about: "Entrance test for Class 6 and Class 9 at the Rashtriya Military Schools.",
    eligibility: ["Age and class rules set in each year's notice"],
    pattern: "Written test, then an interview and a medical exam.",
  },
  "Ashoka University admission": {
    about: "Ashoka's own admission process for its undergraduate programmes. Ashoka is a private university.",
    eligibility: ["Class 12 passed or appearing"],
    pattern: "Application review, with an aptitude test or interview.",
  },
  "FLAME University admission": {
    about: "FLAME's own admission process for its undergraduate programmes. FLAME is a private university.",
    eligibility: ["Class 12 passed or appearing"],
    pattern: "Entrance test or an accepted score, then an essay and an interview.",
  },

  // Railways and public sector companies
  "RRB Technician": {
    about: "Technician posts in Indian Railways.",
    eligibility: ["Class 10 with an ITI trade, or a science diploma or degree for Grade I"],
    pattern: "Computer-based test, document verification and a medical exam.",
  },
  "RRB Paramedical": {
    about: "Nursing, pharmacy, laboratory and other health posts in Indian Railways.",
    eligibility: ["Degree or diploma for the post"],
    pattern: "Computer-based test, document verification and a medical exam.",
  },
  "RRB Ministerial & Isolated": {
    about: "Teachers, translators, law assistants and other specialist posts in Indian Railways.",
    eligibility: ["Depends on the post"],
    pattern: "Computer-based test, with a skill test or teaching test for some posts.",
  },
  "RPF Constable": {
    about: "Constable posts in the Railway Protection Force.",
    eligibility: ["Class 10 passed", "Physical standards apply"],
    pattern: "Computer-based test, physical tests and document verification.",
  },
  "RPF SI": {
    about: "Sub-inspector posts in the Railway Protection Force.",
    eligibility: ["Bachelor's degree", "Physical standards apply"],
    pattern: "Computer-based test, physical tests and document verification.",
  },
  "DMRC recruitment": {
    about: "Recruitment of engineers, managers and operations staff at Delhi Metro.",
    eligibility: ["Degree, diploma or ITI, depending on the post"],
    pattern: "Computer-based test or interview, depending on the post.",
  },
  "NTPC Limited": psu("NTPC, India's largest power company", ["Engineering degree for engineer trainees", "Other posts have their own rules"], "Engineer trainees are usually shortlisted on GATE scores."),
  ONGC: psu("ONGC, the national oil and gas company", ["Engineering or science degree for graduate trainees", "Other posts have their own rules"], "Shortlisting on GATE scores or a computer-based test, then an interview."),
  GAIL: psu("GAIL, the national gas company", ["Engineering degree for executive trainees", "Other posts have their own rules"], "Executive trainees are usually shortlisted on GATE scores."),
  "Power Grid": psu("Power Grid Corporation of India", ["Engineering degree for engineer trainees", "Diploma for diploma trainees"], "Engineer trainees are usually shortlisted on GATE scores; other posts have a computer-based test."),
  BHEL: psu("Bharat Heavy Electricals Limited", ["Degree, diploma or ITI, depending on the post"], "Computer-based test, with an interview for officer posts."),
  SAIL: psu("Steel Authority of India Limited", ["Degree, diploma or ITI, depending on the post"], "Computer-based test, or GATE scores for some trainee posts, then an interview."),
  "Coal India": psu("Coal India Limited", ["Degree in the field of the post"], "GATE scores or a computer-based test, depending on the notice."),
  BEL: psu("Bharat Electronics Limited", ["Engineering degree for engineer posts"], "Computer-based test, with an interview for some posts."),
  AAI: {
    about: "Recruitment of air traffic control and other junior executives at India's airports.",
    eligibility: ["Degree in the field of the post"],
    pattern: "Computer-based test or GATE scores, with a voice test and medical checks for air traffic control.",
  },
  NPCIL: psu("Nuclear Power Corporation of India", ["Engineering degree for executive trainees", "Diploma, ITI or science degree for other posts"], "Executive trainees are usually shortlisted on GATE scores, then interviewed."),
  "BARC OCES/DGFS": {
    about: "Training schemes that recruit scientific officers for the Department of Atomic Energy.",
    eligibility: ["Engineering degree or science postgraduate degree with the required marks"],
    pattern: "Online exam or GATE score, then an interview.",
  },
  "ISRO recruitment": {
    about: "Recruitment of scientists, engineers and technical staff at ISRO centres.",
    eligibility: ["Engineering degree for scientist/engineer posts", "Diploma or ITI for technical posts"],
    pattern: "Written test and an interview or skill test, depending on the post.",
  },
  "DRDO CEPTAM": {
    about: "Recruitment of technical and administrative staff at DRDO laboratories.",
    eligibility: ["Diploma, science degree or ITI, depending on the post"],
    pattern: "Computer-based tests, with a trade or skill test for some posts.",
  },

  // Defence and police recruitment
  "Indian Navy": {
    about: "Entries to the Indian Navy for officers and Agniveers.",
    eligibility: ["Officers: degree, or Class 12 for the B.Tech cadet entry", "Agniveer: Class 10 or 12, depending on the entry"],
    pattern: "Officers: shortlisting and SSB interview. Agniveers: online exam, physical test and medical exam.",
  },
  "Agniveer Vayu": {
    about: "Four-year service in the Indian Air Force under the Agnipath scheme.",
    eligibility: ["Class 12 or an eligible diploma or vocational course", "Unmarried; age limits set in each notice"],
    pattern: "Online test, physical fitness and adaptability tests, and a medical exam.",
  },
  "Indian Coast Guard": {
    about: "Entries to the Indian Coast Guard for enrolled personnel and officers.",
    eligibility: ["Navik and Yantrik: Class 10, Class 12 or a diploma", "Assistant commandant: a degree"],
    pattern: "Computer-based test, physical test and medical exam; a selection board for officers.",
  },
  "SSC CPO": {
    about: "Sub-inspector posts in Delhi Police and the central armed police forces.",
    eligibility: ["Bachelor's degree", "Physical standards apply"],
    pattern: "Two computer-based papers, physical tests and a medical exam.",
  },
  "Delhi Police Constable": {
    about: "Constable posts in Delhi Police, recruited through the Staff Selection Commission.",
    eligibility: ["Class 12 passed", "Physical standards apply"],
    pattern: "Computer-based test, physical tests and a medical exam.",
  },
  "BSF recruitment": capf("the Border Security Force"),
  "CRPF recruitment": capf("the Central Reserve Police Force"),
  "CISF recruitment": capf("the Central Industrial Security Force"),
  "ITBP recruitment": capf("the Indo-Tibetan Border Police"),
  "IB ACIO": {
    about: "Assistant central intelligence officer posts in the Intelligence Bureau.",
    eligibility: ["Bachelor's degree"],
    pattern: "Objective test, descriptive test and an interview.",
  },
  "UP Police": statePolice("Uttar Pradesh"),
  "Bihar Police": statePolice("Bihar"),
  "Rajasthan Police": statePolice("Rajasthan"),
};

export const getFormDetail = (label: string): FormDetail | undefined => FORM_DETAILS[label];
