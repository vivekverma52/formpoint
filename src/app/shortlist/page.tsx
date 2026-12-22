import type { Metadata } from "next";
import { Breadcrumbs, Container } from "@/components/ui";
import { ShortlistView } from "@/components/tools/ShortlistView";
import { ToolHero } from "@/components/tools/ToolHero";
import { getAllColleges } from "@/lib/api";
import s from "./shortlist.module.css";

export const metadata: Metadata = {
  title: "My shortlist & applications",
  robots: { index: false, follow: false },
};

export default async function ShortlistPage() {
  const items = await getAllColleges();
  return (
    <Container>
      <Breadcrumbs items={[{ name: "Home", href: "/" }, { name: "My shortlist" }]} />
      <ToolHero
        icon="heart"
        eyebrow="Saved on this device"
        title={<>My <em>shortlist</em> &amp; applications</>}
        description="Save colleges as you browse, then apply to all of them with one form. Track every application here."
        className={s.heroGap}
      />
      <ShortlistView colleges={items} />
    </Container>
  );
}
