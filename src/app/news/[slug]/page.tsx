import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Badge, Breadcrumbs, Button, Container, LiveBadge, PageHeader } from "@/components/ui";
<<<<<<< HEAD
import { getHome, getNewsArticle } from "@/lib/api";
=======
import { getHome } from "@/lib/api";
import { getNewsBySlug, getNewsList } from "@/lib/content";
>>>>>>> 3029c3b7f3a9d37ea824f5ae11a014ce0ab35d0b
import { dateShort } from "@/lib/format";

type Props = { params: Promise<{ slug: string }> };
export const revalidate = 600;
<<<<<<< HEAD
/** Articles published after the build render on first visit (ISR), not 404. */
=======
// Any slug not prebuilt (a live CMS article published after the last build) still renders on demand.
>>>>>>> 3029c3b7f3a9d37ea824f5ae11a014ce0ab35d0b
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
<<<<<<< HEAD
  const n = await getNewsArticle(slug);
  if (!n) return {};
  // Headline-only items (no body yet) are thin content: keep them out of the index.
  return { title: n.title, robots: n.body ? undefined : { index: false, follow: true } };
=======
  const n = await findArticle(slug);
  // Placeholder (sample, bodyless) articles are thin content: keep them out of the index until the CMS has them.
  return n ? { title: n.title, robots: n.body ? undefined : { index: false, follow: true } } : {};
>>>>>>> 3029c3b7f3a9d37ea824f5ae11a014ce0ab35d0b
}

export default async function NewsPage({ params }: Props) {
  const { slug } = await params;
<<<<<<< HEAD
  const n = await getNewsArticle(slug);
=======
  const n = await findArticle(slug);
>>>>>>> 3029c3b7f3a9d37ea824f5ae11a014ce0ab35d0b
  if (!n) notFound();
  const paras = (n.body ?? "").split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
  return (
    <Container>
      <Breadcrumbs items={[{ name: "Home", href: "/" }, { name: "News" }, { name: n.category }]} />
<<<<<<< HEAD
      <PageHeader eyebrow={`${n.category} · ${dateShort(n.date)}`} title={n.title}
        description={paras.length ? undefined : "The full article will be published here soon."}>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>{n.live && <LiveBadge />}{!paras.length && <Badge tone="amber">Preview</Badge>}</div>
      </PageHeader>
      {paras.length > 0 && (
        <article style={{ maxWidth: "70ch", display: "grid", gap: 16, lineHeight: 1.7, marginBottom: 32 }}>
          {paras.map((p, i) => <p key={i} style={{ margin: 0, whiteSpace: "pre-line" }}>{p}</p>)}
        </article>
=======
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
>>>>>>> 3029c3b7f3a9d37ea824f5ae11a014ce0ab35d0b
      )}
      <Button href="/" iconLeft="chevronLeft">Back to home</Button>
    </Container>
  );
}
