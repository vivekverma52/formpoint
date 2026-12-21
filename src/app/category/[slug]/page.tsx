import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs, ChipLink, Container, Icon, PageHeader, Section } from "@/components/ui";
import { ApplyButton } from "@/components/shortlist/Apply";
import { Button } from "@/components/ui/Button";
import { FormStatus } from "@/components/forms/FormStatus";
import { CATEGORY_SECTIONS, formatFormDate, isExternal, type CategoryItem } from "@/lib/data/categories";
import { getNavCategories } from "@/lib/content";
import s from "./category.module.css";

type Props = { params: Promise<{ slug: string }> };
// A category OPS adds in the CMS after the last build still renders on demand.
export const dynamicParams = true;
export const revalidate = 1800;

export async function generateStaticParams() {
  return (await getNavCategories()).map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const cat = (await getNavCategories()).find((c) => c.slug === slug);
  return cat ? { title: `${cat.label} — counselling, colleges, courses and application forms`, description: cat.description, alternates: { canonical: `/category/${cat.slug}` } } : {};
}

function FormsTable({ items }: { items: CategoryItem[] }) {
  return (
    <div className={s.tableWrap}>
      <table className={s.table}>
        <thead>
          <tr><th scope="col">Exam form</th><th scope="col">Opening date</th><th scope="col">Closing date</th><th scope="col"><span className="sr-only">Link</span></th></tr>
        </thead>
        <tbody>
          {items.map((it) => {
            const opens = formatFormDate(it.opens);
            const closes = formatFormDate(it.closes);
            return (
              <tr key={it.label}>
                <th scope="row">
                  <span className={s.name}>{it.label}</span>
                  {it.note && <span className={s.note}>{it.note}</span>}
                  {(it.opens || it.closes || it.status) && <FormStatus opens={it.opens} closes={it.closes} status={it.status} className={s.statusGap} />}
                </th>
                <td data-label="Opens">{opens ? <time dateTime={it.opens ?? undefined}>{opens}</time> : <span className={s.tba}>To be announced</span>}</td>
                <td data-label="Closes">{closes ? <time dateTime={it.closes ?? undefined}>{closes}</time> : <span className={s.tba}>To be announced</span>}</td>
                <td className={s.action}>
                  {it.href && isExternal(it.href) ? (
                    <Button href={it.href} size="sm" variant="primary" iconRight="arrowRight" aria-label={`Apply for ${it.label} on the official site (opens in a new tab)`}>Apply</Button>
                  ) : (
                    <ApplyButton size="sm" variant="outline">Get help applying</ApplyButton>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export default async function CategoryPage({ params }: Props) {
  const { slug } = await params;
  const cat = (await getNavCategories()).find((c) => c.slug === slug);
  if (!cat) notFound();
  return (
    <>
      <Container>
        <Breadcrumbs items={[{ name: "Home", href: "/" }, { name: cat.label }]} />
        <PageHeader eyebrow="Category" title={cat.label} description={cat.description} />
        <nav className={s.jump} aria-label="On this page">
          {CATEGORY_SECTIONS.map((sec) => <ChipLink key={sec.id} href={`#${sec.id}`}>{sec.title}</ChipLink>)}
        </nav>
      </Container>
      {CATEGORY_SECTIONS.map((sec) => (
        <Section key={sec.id} id={sec.id} title={sec.title} className={s.section}>
          {sec.key === "forms" ? <FormsTable items={cat.forms} /> : <ul className={s.grid}>
            {cat[sec.key].map((it) => (
              <li key={it.label} className={s.item}>
                <div>
                  {it.href ? <Link href={it.href} className={s.name} {...(isExternal(it.href) ? { target: "_blank", rel: "noopener noreferrer" } : {})}>{it.label}</Link> : <span className={s.name}>{it.label}</span>}
                  {it.note && <span className={s.note}>{it.note}</span>}
                </div>
                {sec.key === "counselling" ? (
                  <ApplyButton size="sm" variant="outline">Talk to an advisor</ApplyButton>
                ) : it.href ? (
                  <Link href={it.href} className={s.more} {...(isExternal(it.href) ? { target: "_blank", rel: "noopener noreferrer" } : {})} aria-label={`View ${it.label}`}><Icon name="arrowRight" size={16} /></Link>
                ) : null}
              </li>
            ))}
          </ul>}
        </Section>
      ))}
    </>
  );
}
