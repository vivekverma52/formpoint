import type { Metadata } from "next";
import { Breadcrumbs, Container, PageHeader } from "@/components/ui";
import { LiveFormsProvider } from "@/components/forms/LiveForms";
import { FormsBoard } from "@/components/home/FormsBoard";
import { getForms } from "@/lib/forms";

/** The cached page is the starting point; LiveFormsProvider keeps it current in the browser. */
export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Forms — closing soon, open now, upcoming and closed",
  description: "Every entrance exam and college application form in one place: what closes soon, what opens next, and what has closed.",
  alternates: { canonical: "/forms" },
};

export default async function FormsPage() {
  const forms = await getForms();
  return (
    <Container>
      <Breadcrumbs items={[{ name: "Home", href: "/" }, { name: "Forms" }]} />
      <PageHeader eyebrow="Official exam forms" title="Forms" description="Forms closing in the next 15 days, others open now, those opening later, and those that have already closed." />
      <div style={{ paddingBottom: 56 }}>
        <LiveFormsProvider initial={forms}>
          <FormsBoard viewAll={false} layout="stack" />
        </LiveFormsProvider>
      </div>
    </Container>
  );
}
