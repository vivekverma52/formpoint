import type { Metadata } from "next";
import { Suspense } from "react";
import { Breadcrumbs, Container, Skeleton } from "@/components/ui";
import { Predictor, type PredictorCollege } from "@/components/tools/Predictor";
import { getAllColleges, getExams } from "@/lib/api";
import { getPredictorConfig } from "@/lib/content";

export const metadata: Metadata = {
  title: "College predictor 2026 — JEE Main, JEE Advanced, NEET, CAT, CLAT",
  description: "Free college and rank predictor: see Safe, Likely and Reach colleges for your exam, category and rank. No sign-up.",
  alternates: { canonical: "/predictor" },
};
export const revalidate = 3600;

export default async function PredictorPage() {
  const [exams, all, predictorConfig] = await Promise.all([getExams(), getAllColleges(), getPredictorConfig()]);
  // Only the fields the result cards show — keeps the RSC payload small.
  const colleges: PredictorCollege[] = all.flatMap((c) =>
    c.cutoff ? [{
      slug: c.slug, name: c.name, fullName: c.fullName, short: c.short, city: c.city, state: c.state,
      ownership: c.ownership, stream: c.stream, ...(c.logo ? { logo: c.logo } : {}), nirf: c.nirf, averageLpa: c.averageLpa,
      feeFrom: c.programmes.length ? Math.min(...c.programmes.map((p) => p.feePerYear)) : null,
      cutoff: c.cutoff,
    }] : [],
  );
  return (
    <Container>
      <Breadcrumbs items={[{ name: "Home", href: "/" }, { name: "Predictor" }]} />
      {/* useSearchParams needs a Suspense boundary so the shell can still be prerendered. */}
      <Suspense fallback={<Skeleton height={560} radius={22} />}>
        <Predictor exams={exams} colleges={colleges} predictorConfig={predictorConfig} />
      </Suspense>
    </Container>
  );
}
