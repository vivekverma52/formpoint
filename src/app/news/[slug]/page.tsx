import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Badge, Breadcrumbs, Button, Container, LiveBadge, PageHeader } from "@/components/ui";
import { getHome } from "@/lib/api";
import { getNewsBySlug, getNewsList } from "@/lib/content";
import { dateShort } from "@/lib/format";

type Props = { params: Promise<{ slug: string }> };
export const revalidate = 600;
// Any slug not prebuilt (a live CMS article published after the last build) still renders on demand.
export const dynamicParams = true;

export async function generateStaticParams() {
  const [sample, live] = await Promise.all([getHome(), getNewsList(50)]);
  const slugs = new Set([...sample.news.map((n) => n.slug), ...live.map((n) => n.slug)]);
  return [...slugs].map((slug) => ({ slug }));
}

async function findArticle(slug: string) {
  const live = await getNewsBySlug(slug);
  if (live) return { title: live.title, category: live.category ?? "News", date: live.publishedAt ?? "", live: false, body: live.body };
  const sample = (await getHome()).news.find((x) => x.slug === slug);
  return sample ? { ...sample, body: null } : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const n = await findArticle(slug);
  // Placeholder (sample, bodyless) articles are thin content: keep them out of the index until the CMS has them.
  return n ? { title: n.title, robots: n.body ? undefined : { index: false, follow: true } } : {};
}

export default async function NewsPage({ params }: Props) {
  const { slug } = await params;
  const n = await findArticle(slug);
  if (!n) notFound();
  return (
    <Container>
      <Breadcrumbs items={[{ name: "Home", href: "/" }, { name: "News" }, { name: n.category }]} />
      <PageHeader
        eyebrow={`${n.category}${n.date ? ` · ${dateShort(n.date)}` : ""}`}
        title={n.title}
        description={n.body ? undefined : "The full article will load here from the newsroom CMS."}
      >
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>{n.live && <LiveBadge />}{!n.body && <Badge tone="amber">Preview</Badge>}</div>
      </PageHeader>
      {n.body && (
        <div style={{ maxWidth: 720, display: "flex", flexDirection: "column", gap: 16 }}>
          {n.body.split(/\n{2,}/).map((para, i) => <p key={i} style={{ margin: 0, lineHeight: 1.7 }}>{para}</p>)}
        </div>
      )}
      <Button href="/" iconLeft="chevronLeft">Back to home</Button>
    </Container>
  );
}
