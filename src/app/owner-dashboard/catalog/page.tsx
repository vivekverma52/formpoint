import Link from "next/link";
import { ownerSession, opsGet } from "@/lib/superadmin";
import { LoadError } from "../ops/ui";
import s from "@/components/superadmin/dashboard.module.css";

export const metadata = { title: "Catalog" };

export default async function CatalogPage() {
  const { token } = await ownerSession();
  const [streams, degrees, colleges, districts, categories, exams, boards] = await Promise.all([
    opsGet<unknown[]>("autofill", "/admin/ref/streams", token),
    opsGet<unknown[]>("autofill", "/admin/ref/degrees?limit=200", token),
    opsGet<unknown[]>("autofill", "/admin/colleges?limit=1", token),
    opsGet<unknown[]>("autofill", "/admin/ref/districts?limit=1", token),
    opsGet<unknown[]>("autofill", "/admin/ref/categories", token),
    opsGet<unknown[]>("autofill", "/admin/exams?limit=200", token),
    opsGet<unknown[]>("autofill", "/admin/ref/boards?limit=200", token),
  ]);
  const n = (r: { ok: true; data: unknown[] } | { ok: false }) => (r.ok && Array.isArray(r.data) ? r.data.length : "—");
  const cards = [
    { href: "/owner-dashboard/catalog/streams", label: "Streams", n: n(streams), hint: "Explore top-level groups" },
    { href: "/owner-dashboard/catalog/courses", label: "Courses", n: n(degrees), hint: "Degrees under streams" },
    { href: "/owner-dashboard/catalog/colleges", label: "Colleges", n: colleges.ok ? "Directory" : "—", hint: "Listing + programmes" },
    { href: "/owner-dashboard/catalog/cities", label: "Cities", n: districts.ok ? "Districts" : "—", hint: "District filter options" },
    { href: "/owner-dashboard/catalog/filters", label: "Filters", n: n(categories), hint: "Category and state lookups" },
    { href: "/owner-dashboard/catalog/exams", label: "Exams", n: n(exams), hint: "Entrance, recruitment, and scholarship exams" },
    { href: "/owner-dashboard/catalog/boards", label: "Boards", n: n(boards), hint: "Secondary and senior-secondary boards" },
  ];
  const failed = [streams, degrees, colleges, districts, categories, exams, boards].find((r) => !r.ok);
  return (
    <>
      <div className={s.lead}>
        <div>
          <h2>Catalog</h2>
          <p>Live streams, degrees, colleges, districts, filters, exams, and boards.</p>
        </div>
      </div>
      {failed && !failed.ok ? <LoadError message={failed.message} /> : null}
      <div className={s.hubGrid}>
        {cards.map((c) => (
          <Link key={c.href} href={c.href} className={s.hubCard}>
            <b className="num">{c.n}</b>
            <span>{c.label}</span>
            <small>{c.hint}</small>
          </Link>
        ))}
      </div>
    </>
  );
}
