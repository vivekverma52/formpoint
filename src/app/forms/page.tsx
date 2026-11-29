import type { Metadata } from "next";
import { Breadcrumbs, Container, PageHeader } from "@/components/ui";
import { FormsBoard } from "@/components/home/FormsBoard";
import { getFormItems } from "@/lib/exams";

/** Rebuilt hourly so forms move from upcoming to closing soon to closed as dates pass. */
export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Forms — closing soon, upcoming and closed",
  description: "Every entrance exam and college application form in one place: what closes soon, what opens next, and what has closed.",
  alternates: { canonical: "/forms" },
};

export default async function FormsPage() {
  const { items, sample } = await getFormItems();
  return (
    <Container>
      <Breadcrumbs items={[{ name: "Home", href: "/" }, { name: "Forms" }]} />
      <PageHeader eyebrow={sample ? "Sample dates" : "Official exam forms"} title="Forms" description="Forms closing in the next 45 days, those opening later, and those that have already closed." />
      <div style={{ paddingBottom: 56 }}>
        <FormsBoard deadlines={items} viewAll={false} layout="stack" />
      </div>
    </Container>
  );
}
