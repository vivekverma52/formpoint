/**
 * Student name parts. autofill-service stores first / middle / last separately and builds a read-only `fullName`
 * from them (blanks skipped) for portals with a single "Full name" box.
 */

type Part = string | null | undefined;
export interface NameParts { first: string; middle: string; last: string }

/** The full name exactly as autofill-service builds it: first + middle + last, single spaces, blanks skipped. */
export function joinName(...parts: Part[]): string {
  return parts.map((p) => (p ?? "").trim().replace(/\s+/g, " ")).filter(Boolean).join(" ");
}

/**
 * Splits a single full name into the three boxes: first word, last word, anything between as the middle name.
 * One word is a first name only ("Suraj" → first "Suraj"), since many students have no surname.
 */
export function splitName(full: Part): NameParts {
  const [first = "", ...rest] = (full ?? "").trim().split(/\s+/).filter(Boolean);
  const last = rest.pop() ?? "";
  return { first, middle: rest.join(" "), last };
}

/**
 * The name boxes for a saved profile: its own parts, or (for profiles saved before the split, which only have
 * `fullName`) a best-guess split the student checks before saving. `guessed` says which.
 */
export function nameParts(p: { firstName?: Part; middleName?: Part; lastName?: Part; fullName?: Part } | null): NameParts & { guessed: boolean } {
  if (p?.firstName?.trim()) return { first: p.firstName.trim(), middle: p.middleName?.trim() ?? "", last: p.lastName?.trim() ?? "", guessed: false };
  const s = splitName(p?.fullName);
  return { ...s, guessed: Boolean(s.first) };
}
