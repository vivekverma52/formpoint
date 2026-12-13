import type { Metadata } from "next";
import Link from "next/link";
import { Badge, Breadcrumbs, Card, Container, EmptyState, LiveBadge, PageHeader } from "@/components/ui";
import { getHome } from "@/lib/api";
import { getNewsList } from "@/lib/content";
import { dateShort } from "@/lib/format";

export const revalidate = 600;

export const metadata: Metadata = {
  title: "Admissions news",
  description: "The latest counselling, exam and placement news.",
  alternates: { canonical: "/news" },
};

export default async function NewsListPage() {
  const live = await getNewsList(50);
  const sample = live.length ? [] : (await getHome()).news; // sample fallback only when the CMS has nothing published yet
  const articles = live.length
    ? live.map((n) => ({ slug: n.slug, title: n.title, category: n.category ?? "News", date: n.publishedAt ?? "", live: n.live }))
    : sample;

  return (
    <Container>
      <Breadcrumbs items={[{ name: "Home", href: "/" }, { name: "News" }]} />
      <PageHeader eyebrow="Stay updated" title="Admissions news" description="Counselling rounds, exam dates and placement updates, as they happen." />
      {articles.length === 0 ? (
        <EmptyState title="No news yet" description="Check back soon." />
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 16 }}>
          {articles.map((n) => (
            <Card key={n.slug} as="article" interactive>
              <Link href={`/news/${n.slug}`} style={{ display: "flex", flexDirection: "column", gap: 8, color: "inherit", textDecoration: "none" }}>
                <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span className="eyebrow">{n.category}{n.date ? ` · ${dateShort(n.date)}` : ""}</span>
                  {n.live && <LiveBadge />}
                </span>
                <b>{n.title}</b>
              </Link>
            </Card>
          ))}
        </div>
      )}
    </Container>
  );
}
