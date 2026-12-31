/**
 * College names the way students say them: "IIT Bombay", not "Indian Institute of Technology, Bombay".
 * Pure and client-safe: used by the compare search (to understand "iit bombay") and to label colleges.
 */

/** Long official phrase → the short form students use. Longer phrases first, so IIIT wins over IIT. */
const ABBR: [long: string, short: string][] = [
  ["Jawaharlal Institute of Post Graduate Medical Education and Research", "JIPMER"],
  ["Postgraduate Institute of Medical Education and Research", "PGIMER"],
  ["Indian Institute of Science Education and Research", "IISER"],
  ["Indian Institute of Information Technology", "IIIT"],
  ["Birla Institute of Technology and Science", "BITS"],
  ["All India Institute of Medical Sciences", "AIIMS"],
  ["National Law School of India University", "NLSIU"],
  ["Indian Institute of Technology", "IIT"],
  ["Indian Institute of Management", "IIM"],
  ["Indian Institute of Science", "IISc"],
  ["National Institute of Technology", "NIT"],
  ["Vellore Institute of Technology", "VIT"],
  ["Delhi Technological University", "DTU"],
  ["Christian Medical College", "CMC"],
  ["NALSAR University of Law", "NALSAR"],
  ["National Law University", "NLU"],
];

/** Old and new city names, so "IIT Madras" and "IIT Chennai" find the same college. */
const CITY_ALIASES = [["bombay", "mumbai"], ["madras", "chennai"], ["bangalore", "bengaluru"], ["calcutta", "kolkata"], ["trichy", "tiruchirappalli", "tiruchirapalli"], ["surathkal", "karnataka"]];

const SMALL = /^(of|and|the|for|in|at|on|to|&)$/i;

export const normalize = (v: string) =>
  v.toLowerCase().normalize("NFKD").replace(/&/g, " and ").replace(/[^a-z0-9]+/g, " ").trim();

/** "INDIAN INSTITUTE OF SCIENCE" → "Indian Institute of Science". Leaves mixed-case names alone. */
export function tidyCase(name: string): string {
  const letters = name.replace(/[^A-Za-z]/g, "");
  if (!letters || letters.replace(/[^A-Z]/g, "").length / letters.length < 0.7) return name;
  return name.toLowerCase().split(/(\s+)/).map((w, i) => (i > 0 && SMALL.test(w) ? w : w.replace(/^\p{L}/u, (c) => c.toUpperCase()))).join("");
}

/** The short name a student would use: "IIT Bombay", "AIIMS New Delhi", "BITS Pilani". */
export function shortCollegeName(name: string): string {
  let out = tidyCase(name).replace(/\s*\([^)]*\)/g, "").replace(/\s+/g, " ").trim();
  for (const [long, short] of ABBR) {
    const re = new RegExp(long.replace(/ and /gi, " (?:and|&) ").replace(/\s+/g, "[\\s,]+"), "i");
    if (re.test(out)) { out = out.replace(re, short); break; }
  }
  return out
    .replace(/\s*['‘’"“”][^'‘’"“”]*['‘’"“”]\s*/g, " ") // BITS 'BITS' Pilani → BITS Pilani
    .replace(/\s*,\s*/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export interface ParsedQuery {
  /** Every word that must appear, after expanding short forms (each with its alternatives). */
  words: string[][];
  /** The expanded official phrase, when the query used a short form ("indian institute of technology"). */
  phrase: string | null;
  /** The words the student typed besides the short form ("bombay" in "iit bombay"). */
  rest: string[][];
  /** The best single string to send to the directory's name search. */
  backend: string;
}

/** "iit bombay" → words [indian][institute][of][technology][bombay|mumbai], phrase "indian institute of technology". */
export function parseCollegeQuery(q: string): ParsedQuery {
  const tokens = normalize(q).split(" ").filter(Boolean);
  const words: string[][] = [];
  const rest: string[][] = [];
  let phrase: string | null = null;
  for (const t of tokens) {
    const hit = ABBR.find(([, short]) => short.toLowerCase() === t);
    if (hit) {
      const long = normalize(hit[0]);
      phrase ??= long;
      for (const w of long.split(" ")) words.push([w]);
      continue;
    }
    const alias = CITY_ALIASES.find((g) => g.includes(t)) ?? [t];
    words.push(alias);
    rest.push(alias);
  }
  const plain = tokens.filter((t) => !ABBR.some(([, short]) => short.toLowerCase() === t));
  const longest = [...plain].sort((a, b) => b.length - a.length)[0];
  return { words, phrase, rest, backend: phrase ?? (longest && longest.length >= 3 ? (plain.length > 1 ? plain.join(" ") : longest) : q.trim()) };
}

/**
 * How well a college matches: null if a word is missing, otherwise higher is better. Words match the start of a word
 * ("b" finds Bombay, not "Kharagpur, West Bengal" before it), and words found in the college's own short name count most.
 */
export function matchScore(p: ParsedQuery, haystack: string, name: string, label = name): number | null {
  const hay = normalize(haystack).split(" ");
  const has = (words: string[], alts: string[]) => alts.some((w) => words.some((h) => h.startsWith(w)));
  if (!p.words.every((alts) => has(hay, alts))) return null;
  const n = normalize(name);
  // "IIT" means an IIT: the full phrase has to be there, in order (not just its words scattered through a name).
  if (p.phrase && !n.includes(p.phrase)) return null;
  const own = normalize(label).split(" ").filter((w) => !SMALL.test(w));
  let score = 0;
  for (const alts of p.rest) if (has(own, alts)) score += 30;
  if (p.words[0]?.some((w) => n.startsWith(w))) score += 20;
  return score - n.length / 100;
}

/** Two letters for a round badge: "IIT Bombay" → IB, "NLSIU" → NL, "AIIMS New Delhi" → AN. */
export function badgeLetters(label: string): string {
  const words = label.replace(/[^A-Za-z\s]/g, " ").split(/\s+/).filter((w) => w && !/^(of|and|the|for|in|at)$/i.test(w));
  if (!words.length) return "?";
  if (words.length === 1) return words[0]!.slice(0, 2).toUpperCase();
  return (words[0]![0]! + words[1]![0]!).toUpperCase();
}
