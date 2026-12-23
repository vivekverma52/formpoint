import type { College } from "./types";

export const SITE = {
  name: "FormPoint",
  tagline: "Find, compare and apply to colleges with one form.",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.formpoint.in",
  locale: "en_IN",
  /** Footer social links. TODO: these handles are placeholders; replace with FormPoint's real profile URLs. */
  social: [
    { label: "X", icon: "x", href: "https://x.com/formpoint" },
    { label: "Instagram", icon: "instagram", href: "https://www.instagram.com/formpoint.in/" },
    { label: "LinkedIn", icon: "linkedin", href: "https://www.linkedin.com/company/formpoint" },
    { label: "YouTube", icon: "youtube", href: "https://www.youtube.com/@formpoint" },
  ],
} as const;

export const absoluteUrl = (path: string) => new URL(path, SITE.url).toString();

/** The site-wide share card, rendered by app/opengraph-image.tsx. */
export const OG_IMAGE = { url: "/opengraph-image", width: 1200, height: 630, alt: `${SITE.name}: ${SITE.tagline}` } as const;

/**
 * Open Graph fields every page shares. A page that sets its own `openGraph` replaces the root one entirely
 * (Next merges metadata per top-level key), so spread this in or the page loses its site name and share image.
 */
export const OG_BASE = { siteName: SITE.name, locale: SITE.locale, images: [OG_IMAGE] };

/** Serialize JSON-LD for a <script> tag. Escapes "<" so text from the CMS can't close the tag early. */
export const jsonLd = (data: unknown) => JSON.stringify(data).replace(/</g, "\\u003c");

/** A plain-text description of at most `max` characters, cut at a word boundary. */
export function excerpt(text: string, max = 155) {
  const flat = text.replace(/\s+/g, " ").trim();
  if (flat.length <= max) return flat;
  const cut = flat.slice(0, max - 1);
  return `${cut.slice(0, cut.lastIndexOf(" ") > 0 ? cut.lastIndexOf(" ") : cut.length)}…`;
}

const PUBLISHER = {
  "@type": "Organization",
  name: SITE.name,
  url: SITE.url,
  logo: { "@type": "ImageObject", url: absoluteUrl("/icon-512.png"), width: 512, height: 512 },
};

/** Home page: who runs the site (Organization) and what the site is called (WebSite, used for the site name in results).
 *  `sameAs` is left out until SITE.social holds FormPoint's real profiles: placeholder handles would point Google at
 *  accounts that aren't ours. */
export function siteJsonLd() {
  return [
    { "@context": "https://schema.org", ...PUBLISHER, description: SITE.tagline },
    { "@context": "https://schema.org", "@type": "WebSite", name: SITE.name, url: SITE.url, inLanguage: "en-IN", publisher: { "@type": "Organization", name: SITE.name } },
  ];
}

export function articleJsonLd(a: { title: string; description: string; href: string; publishedAt?: string; category?: string }) {
  return {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: a.title.slice(0, 110),
    description: a.description,
    mainEntityOfPage: absoluteUrl(a.href),
    image: [absoluteUrl(OG_IMAGE.url)],
    ...(a.publishedAt ? { datePublished: a.publishedAt, dateModified: a.publishedAt } : {}),
    ...(a.category ? { articleSection: a.category } : {}),
    author: { "@type": "Organization", name: SITE.name, url: SITE.url },
    publisher: PUBLISHER,
  };
}

/** schema.org JSON-LD for a college page. Ratings are deliberately omitted:
 * Google doesn't show review stars for ratings a site publishes about
 * organisations it lists, and marking them up anyway risks a manual action. */
export function collegeJsonLd(c: College) {
  return {
    "@context": "https://schema.org",
    "@type": "CollegeOrUniversity",
    name: c.fullName,
    alternateName: c.short,
    foundingDate: String(c.established),
    url: absoluteUrl(`/college/${c.slug}`),
    address: { "@type": "PostalAddress", addressLocality: c.city, addressRegion: c.state, addressCountry: "IN" },
    hasCourse: c.programmes.map((p) => ({
      "@type": "Course",
      name: p.label,
      provider: { "@type": "CollegeOrUniversity", name: c.fullName },
      offers: { "@type": "Offer", price: p.feePerYear, priceCurrency: "INR", category: "Tuition per year" },
    })),
  };
}

/** Only the last crumb (the current page) may go without an href. */
export function breadcrumbJsonLd(items: { name: string; href?: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, ...(it.href ? { item: absoluteUrl(it.href) } : {}) })),
  };
}

export function faqJsonLd(qa: { q: string; a: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: qa.map(({ q, a }) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
  };
}
