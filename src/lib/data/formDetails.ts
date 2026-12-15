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
    pattern: "Pen-and-paper exam of 3 hours; Physics, Chemistry and Biology.",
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
};

export const getFormDetail = (label: string): FormDetail | undefined => FORM_DETAILS[label];
