import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { directoryCollegeHref, getDirectoryCollege, ownershipLabel, typeLabel } from "@/lib/directory";

type Props = { params: Promise<{ id: string; slug?: string[] }> };

/** Built on first visit, then cached for a day (88k pages: none are prebuilt). */
export const revalidate = 86400;
export async function generateStaticParams() { return []; }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const c = await getDirectoryCollege(id);
  if (!c) return {};
  const place = [c.districtName, c.stateName].filter(Boolean).join(", ");
  return {
    title: `${c.name}${place ? `, ${place}` : ""}`,
    description: `${c.name}: ${typeLabel(c.institutionType)}, ${ownershipLabel(c.ownership)}${place ? `, in ${place}` : ""}. AICTE-listed institution.`,
    alternates: { canonical: directoryCollegeHref(c) },
  };
}

/**
 * This page predates /college/[slug] (the real, actively-maintained college detail page --
 * real rankings/placements/faculty/financials/admission-steps/alumni/hostels/similar colleges,
 * exact-slug backend lookup). Rather than keep two implementations in sync, every visit here
 * (old links, bookmarks, search-engine-indexed URLs) permanently redirects to the real page.
 */
export default async function DirectoryCollegePage({ params }: Props) {
  const { id } = await params;
  const c = await getDirectoryCollege(id);
  if (!c || !c.slug) notFound();
  permanentRedirect(`/college/${c.slug}`);
}
