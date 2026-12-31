import type { Metadata } from "next";
import { ShortsFeed } from "@/components/shorts/ShortsFeed";
import { getRecommendedShorts } from "@/lib/shorts";

export const metadata: Metadata = {
  title: "Shorts — real campus videos from colleges",
  description: "Real videos uploaded by colleges, ranked by relevance to your stream and how much other students are watching.",
};

type Props = { searchParams: Promise<{ stream?: string }> };

export default async function ShortsPage({ searchParams }: Props) {
  const { stream } = await searchParams;
  const streamCode = stream ? stream.toUpperCase() : null;
  const page = await getRecommendedShorts(streamCode ? [streamCode] : []);
  return <ShortsFeed initialItems={page.items} initialStream={streamCode} initialTotal={page.totalCount} />;
}
