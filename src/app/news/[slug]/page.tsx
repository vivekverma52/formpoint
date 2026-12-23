import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Badge, Breadcrumbs, Button, Container, LiveBadge, PageHeader } from "@/components/ui";
import { getHome } from "@/lib/api";
import { getNewsBySlug, getNewsList } from "@/lib/content";
import { dateShort } from "@/lib/format";
import { articleJsonLd, excerpt, jsonLd, OG_BASE, SITE } from "@/lib/site";

type Props = { params: Promise<{ slug: string }> };
export const revalidate = 600;
/** Articles published after the build render on first visit (ISR), not 404. */
export const dynamicParams = true;

export async function generateStaticParams() {
  const [sample, live] = await Promise.all([getHome(), getNewsList(50)]);
  const slugs = new Set([...sample.news.map((n) => n.slug), ...live.map((n) => n.slug)]);
  return [...slugs].map((slug) => ({ slug }));
}

async function findArticle(slug: string) {
  const live = await getNewsBySlug(slug);
  if (live) return { title: live.title, category: live.category ?? "News", date: live.publishedAt ?? "", live: live.live, body: live.body };
  const sample = (await getHome()).news.find((x) => x.slug === slug);
  return sample ? { ...sample, body: null } : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const n = await findArticle(slug);
  if (!n) return {};
  const description = describe(n);
  return {
    title: n.title,
    description,
    alternates: { canonical: `/news/${slug}` },
    openGraph: { ...OG_BASE, type: "article", title: n.title, description, url: `/news/${slug}`, section: n.category, ...(n.date ? { publishedTime: n.date } : {}) },
    // Headline-only items (no body yet) are thin content: keep them out of the index.
    robots: n.body ? undefined : { index: false, follow: true },
  };
}

const describe = (n: { title: string; category: string; body: string | null }) =>
  n.body ? excerpt(n.body) : `${n.category}: ${n.title}. Admissions news from ${SITE.name}.`;

export default async function NewsPage({ params }: Props) {
  const { slug } = await params;
  const n = await findArticle(slug);
  if (!n) notFound();
  const paras = (n.body ?? "").split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
  return (
    <Container>
      {n.body && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(articleJsonLd({ title: n.title, description: describe(n), href: `/news/${slug}`, publishedAt: n.date || undefined, category: n.category })) }} />
      )}
      <Breadcrumbs items={[{ name: "Home", href: "/" }, { name: "News", href: "/news" }, { name: n.category }]} />
      <PageHeader
        eyebrow={`${n.category}${n.date ? ` · ${dateShort(n.date)}` : ""}`}
        title={n.title}
        description={paras.length ? undefined : "The full article will be published here soon."}
      >
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>{n.live && <LiveBadge />}{!paras.length && <Badge tone="amber">Preview</Badge>}</div>
      </PageHeader>
      {paras.length > 0 && (
        <article style={{ maxWidth: "70ch", display: "grid", gap: 16, lineHeight: 1.7, marginBottom: 32 }}>
          {paras.map((p, i) => <p key={i} style={{ margin: 0, whiteSpace: "pre-line" }}>{p}</p>)}
        </article>
      )}
      <Button href="/" iconLeft="chevronLeft">Back to home</Button>
    </Container>
  );
}
