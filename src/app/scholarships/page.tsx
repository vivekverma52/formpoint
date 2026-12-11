import type { Metadata } from "next";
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
    </Container>
  );
}
