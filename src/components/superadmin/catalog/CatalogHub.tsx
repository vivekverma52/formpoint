"use client";

import Link from "next/link";
import { useCatalog } from "./CatalogStore";

import s from "../dashboard.module.css";

export function CatalogHub() {
  const { state } = useCatalog();
  const cards = [
    { href: "/owner-dashboard/catalog/streams", label: "Streams", n: state.streams.length, hint: "Explore top-level groups" },
    { href: "/owner-dashboard/catalog/courses", label: "Courses", n: state.courses.length, hint: "Degrees under streams" },
    { href: "/owner-dashboard/catalog/colleges", label: "Colleges", n: state.colleges.length, hint: "Listing + programmes" },
    { href: "/owner-dashboard/catalog/cities", label: "Cities", n: state.cities.length, hint: "City filter options" },
    { href: "/owner-dashboard/catalog/filters", label: "Filter bands", n: state.filters.feeBands.length, hint: "Fee / package / rating" },
  ];

  return (
    <>
      <div className={s.lead}>
        <div>
          <h2>Catalog</h2>
          <p>Manage streams, courses, and colleges that power Explore and listing filters. Demo data for now.</p>
        </div>
      </div>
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
