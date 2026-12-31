/**
 * Real institution logos only exist as bundled files (public/logos/*.png) for the ~20 colleges in the
 * old sample dataset -- the bulk-imported AISHE/AICTE directory (86k+ real institutions) has no logo
 * source at all yet. This maps each of those bundled logos to its REAL backend slug (which differs from
 * the old sample's short slug, e.g. "iit-madras" vs "indian-institute-of-technology-madras"), resolved
 * once against the live API. Anything not in this map falls back to the Monogram initials -- never fabricated.
 *
 * "fms-delhi" (Faculty of Management Studies, Delhi) has no confident real-slug match in the live
 * directory and was left out rather than guessed.
 */
export const KNOWN_LOGOS: Record<string, string> = {
  "indian-institute-of-technology-madras": "/logos/iit-madras.png",
  "indian-institute-of-technology-delhi": "/logos/iit-delhi.png",
  "indian-institute-of-technology-bombay": "/logos/iit-bombay.png",
  "indian-institute-of-technology-kanpur": "/logos/iit-kanpur.png",
  "indian-institute-of-technology-kharagpur": "/logos/iit-kharagpur.png",
  "national-institute-of-technology-tiruchirapalli": "/logos/nit-trichy.png",
  "international-institute-of-information-technology-hyderabad": "/logos/iiit-hyderabad.png",
  "delhi-technological-university": "/logos/dtu.png",
  "birla-institute-of-technology-and-science-bits-pilani": "/logos/bits-pilani.png",
  "vellore-institute-of-technology": "/logos/vit-vellore.png",
  "jadavpur-university": "/logos/jadavpur.png",
  "chandigarh-university-2": "/logos/chandigarh-university.png",
  "indian-institute-of-management-ahmedabad": "/logos/iim-ahmedabad.png",
  "indian-institute-of-management-bangalore": "/logos/iim-bangalore.png",
  "all-india-institute-of-medical-sciences-new-delhi": "/logos/aiims-delhi.png",
  "christian-medical-college-vellore": "/logos/cmc-vellore.png",
  "national-law-school-of-india-university-bangalore": "/logos/nlsiu.png",
  "christ-university-bangalore": "/logos/christ.png",
  "shri-ram-college-of-commerce-2": "/logos/srcc.png",
};
