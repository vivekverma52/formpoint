import type { Metadata } from "next";
import { Breadcrumbs, Container, EmptyState, PageHeader } from "@/components/ui";
import { HelpForm } from "@/components/layout/HelpForm";
import { getScholarships } from "@/lib/scholarships";
import { ScholarshipFinder } from "./ScholarshipFinder";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Scholarships for students — government schemes, amounts and deadlines",
  description: "Central and state government scholarships in one place: who can apply, how much you get and the last date to apply.",
  alternates: { canonical: "/scholarships" },
};

/** Public catalog from autofill-service GET /scholarships; filtering happens in the browser. */
export default async function ScholarshipsPage() {
  const items = await getScholarships();
  return (
    <Container>
      <Breadcrumbs items={[{ name: "Home", href: "/" }, { name: "Scholarships" }]} />
      <PageHeader eyebrow="Scholarships" title="Scholarships you can apply for" description="Government schemes for school and college students: who can apply, how much you get, and the last date." />
      {items === null ? (
        <EmptyState title="Scholarships are temporarily unavailable." description="Please try again in a few minutes." />
      ) : items.length === 0 ? (
        <EmptyState title="No scholarships listed yet." description="New schemes are added as they open. Check back soon." />
      ) : (
        <ScholarshipFinder items={items} today={new Date().toISOString().slice(0, 10)} />
      )}
      <div style={{ maxWidth: 560, margin: "0 0 56px" }}>
        <HelpForm context="scholarships" title="Not sure which scholarship fits you?" text="Leave your email or mobile number and our team will help you find the schemes you qualify for." />
      </div>
    </Container>
  );
}
