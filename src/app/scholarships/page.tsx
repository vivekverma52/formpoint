import type { Metadata } from "next";
<<<<<<< HEAD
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
=======
import { Badge, Breadcrumbs, Card, Container, EmptyState, PageHeader } from "@/components/ui";
import { getGovtScholarships } from "@/lib/content";

export const revalidate = 1800;

export const metadata: Metadata = {
  title: "Government scholarships",
  description: "Central and state government scholarship schemes for students, from the National Scholarship Portal catalog.",
  alternates: { canonical: "/scholarships" },
};

export default async function ScholarshipsPage() {
  const schemes = await getGovtScholarships({ limit: 100 });

  return (
    <Container>
      <Breadcrumbs items={[{ name: "Home", href: "/" }, { name: "Scholarships" }]} />
      <PageHeader eyebrow="Money for college" title="Government scholarships" description="Central and state schemes, as published on the National Scholarship Portal. Confirm current rules on the official site before applying." />
      {schemes.length === 0 ? (
        <EmptyState title="Nothing published yet" description="Check back soon — the catalog is updated regularly." />
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: 16 }}>
          {schemes.map((sc) => (
            <Card key={sc.id} as="article" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <span style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <Badge tone={sc.schemeLevel === "CENTRAL" ? "blue" : "green"}>{sc.schemeLevel === "CENTRAL" ? "Central" : sc.stateCode ? `State · ${sc.stateCode}` : "State"}</Badge>
              </span>
              <b>{sc.name}</b>
              {sc.eligibilityText && <p style={{ margin: 0, fontSize: 14, color: "var(--mute)" }}>{sc.eligibilityText}</p>}
              {sc.benefitText && <p style={{ margin: 0, fontSize: 14 }}>{sc.benefitText}</p>}
              {sc.officialUrl && (
                <a href={sc.officialUrl} target="_blank" rel="noopener noreferrer nofollow" style={{ fontSize: 13 }}>
                  Official guidelines ↗
                </a>
              )}
            </Card>
          ))}
        </div>
      )}
>>>>>>> 3029c3b7f3a9d37ea824f5ae11a014ce0ab35d0b
    </Container>
  );
}
