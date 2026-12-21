/**
 * Application-form dates kept in the frontend, for exams the backend has no dates for yet.
 *
 * The backend always wins: as soon as GET /exams has an opening or closing date for a `code` (or says its form is
 * open or closed), that exam's entry here is ignored, with no code change. See lib/form-merge.ts.
 *
 * To add or change an exam, edit this list:
 *   code    the exam's code in the backend (GET /exams), or a new one if the backend doesn't list the exam
 *   opens / closes   "YYYY-MM-DD" (whole Indian day) or an exact time, "2027-01-15T17:00:00+05:30"; leave out if not announced
 *   status  only when there are no dates: "ANNOUNCED" puts it under Upcoming as "Dates awaited"
 *   source  the official page the dates were read from; checked: the day they were read
 * Only dates printed by the exam body belong here.
 */
export interface FormDates {
  code: string;
  name: string;
  by: string;
  opens?: string;
  closes?: string;
  status?: "ANNOUNCED";
  /** Where Apply goes. */
  href: string;
  source: string;
  checked: string;
}

export const FORM_DATES: FormDates[] = [
  // Open or opening soon
  { code: "MAT", name: "MAT", by: "All India Management Association", closes: "2026-12-21", href: "https://mat.aima.in", source: "https://mat.aima.in", checked: "2026-12-19" }, // December session, computer-based test
  { code: "IBSAT", name: "IBSAT", by: "ICFAI Business School", closes: "2026-12-22", href: "https://ibsindia.org", source: "https://ibsindia.org", checked: "2026-12-19" },
  { code: "NAVY_BTECH", name: "Indian Navy 10+2 B.Tech", by: "Indian Navy", opens: "2026-12-18", closes: "2027-01-11", href: "https://www.joinindiannavy.gov.in", source: "https://www.joinindiannavy.gov.in", checked: "2026-12-19" }, // Cadet entry, July 2027 course
  { code: "NEST", name: "NEST", by: "NISER and UM-DAE CEBS", status: "ANNOUNCED", href: "https://www.nestexam.in", source: "https://www.nestexam.in", checked: "2026-12-19" }, // site says registration starts in January 2027, no day given
  { code: "IISER_IAT", name: "IISER IAT", by: "IISERs", status: "ANNOUNCED", href: "https://iiseradmission.in", source: "https://iiseradmission.in", checked: "2026-12-19" }, // exam on 6 June 2027; form dates not out
  // Recently closed
  { code: "AFCAT", name: "AFCAT", by: "Indian Air Force", opens: "2026-11-12T11:00:00+05:30", closes: "2026-12-18", href: "https://afcat.edcil.co.in", source: "https://afcat.edcil.co.in", checked: "2026-12-19" }, // 01/2027; extended from 11 December
  { code: "XAT", name: "XAT", by: "XLRI Jamshedpur", opens: "2026-07-15", closes: "2026-12-11", href: "https://xatonline.in", source: "https://xatonline.in", checked: "2026-12-19" },
  { code: "NID_DAT", name: "NID DAT", by: "National Institute of Design", closes: "2026-12-01T14:00:00+05:30", href: "https://admissions.nid.edu", source: "https://admissions.nid.edu", checked: "2026-12-19" },
  { code: "UCEED", name: "UCEED", by: "IIT Bombay", opens: "2026-10-01T17:00:00+05:30", closes: "2026-11-10T17:00:00+05:30", href: "https://www.uceed.iitb.ac.in", source: "https://www.uceed.iitb.ac.in", checked: "2026-12-19" }, // last date with late fee
  { code: "CEED", name: "CEED", by: "IIT Bombay", opens: "2026-10-01T17:00:00+05:30", closes: "2026-11-10T17:00:00+05:30", href: "https://www.ceed.iitb.ac.in", source: "https://www.ceed.iitb.ac.in", checked: "2026-12-19" }, // last date with late fee
];
