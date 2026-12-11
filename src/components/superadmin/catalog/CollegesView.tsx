"use client";

import { useMemo, useState } from "react";
import { Badge, Button } from "@/components/ui";
import { useOwnerDrawer } from "../DrawerProvider";
import { useCatalog } from "./CatalogStore";
import { feeMatchesBand, type CatalogCollege } from "./dummy-catalog";
import { CatalogFilters, EMPTY_COLLEGE_FILTERS, type CollegeFilterValue } from "./CatalogFilters";
import { CollegeForm } from "./CollegeForm";
import s from "../dashboard.module.css";

function primaryFee(c: CatalogCollege, courseKey: string) {
  if (courseKey !== "all") {
    const hit = c.programmes.find((p) => p.courseKey === courseKey);
    if (hit) return hit.feePerYear;
  }
  return c.programmes[0]?.feePerYear ?? 0;
}

export function CollegesView() {
  const { state } = useCatalog();
  const { openDrawer } = useOwnerDrawer();
  const [filters, setFilters] = useState<CollegeFilterValue>(EMPTY_COLLEGE_FILTERS);

  const rows = useMemo(() => {
    const needle = filters.q.trim().toLowerCase();
    const band = state.filters.feeBands.find((b) => b.id === filters.fee);
    const minPkg = filters.minPackage === "all" ? null : Number(filters.minPackage);
    const minRating = filters.minRating === "all" ? null : Number(filters.minRating);

    return state.colleges.filter((c) => {
      if (filters.stream !== "all" && c.streamKey !== filters.stream) {
        const courseKeys = new Set(
          state.courses.filter((x) => x.streamKey === filters.stream).map((x) => x.key),
        );
        if (!c.programmes.some((p) => courseKeys.has(p.courseKey))) return false;
      }
      if (filters.course !== "all" && !c.programmes.some((p) => p.courseKey === filters.course)) return false;
      if (filters.city !== "all" && c.city !== filters.city) return false;
      if (filters.state !== "all" && c.state !== filters.state) return false;
      if (filters.ownership !== "all" && c.ownership !== filters.ownership) return false;
      if (filters.sponsored === "yes" && !c.sponsored) return false;
      if (filters.active === "active" && !c.active) return false;
      if (filters.active === "inactive" && c.active) return false;
      if (band && !feeMatchesBand(primaryFee(c, filters.course), band)) return false;
      if (minPkg !== null && (c.averageLpa == null || c.averageLpa < minPkg)) return false;
      if (minRating !== null && c.rating < minRating) return false;
      if (!needle) return true;
      return [c.name, c.slug, c.city, c.state, c.short].some((v) => v.toLowerCase().includes(needle));
    });
  }, [state.colleges, state.courses, state.filters.feeBands, filters]);

  const openForm = (initial?: CatalogCollege) => {
    openDrawer({
      title: initial ? "Edit college" : "Add college",
      eyebrow: "Catalog",
      description: "Full Explore listing record including programmes and placements.",
      width: 560,
      content: <CollegeForm initial={initial} />,
    });
  };

  return (
    <>
      <div className={s.lead}>
        <div>
          <h2>Colleges</h2>
          <p>Public listing catalog. Filters rebuild from streams, courses, cities, and filter bands.</p>
        </div>
        <div className={s.actions}>
          <Button variant="primary" iconLeft="cap" onClick={() => openForm()}>Add college</Button>
        </div>
      </div>

      <div className={s.card}>
        <CatalogFilters value={filters} onChange={setFilters} />
        <div className={s.tableWrap}>
          <table className={s.table}>
            <thead>
              <tr>
                <th>College</th>
                <th>Location</th>
                <th>Stream</th>
                <th>Ownership</th>
                <th>NIRF</th>
                <th>Rating</th>
                <th>Programmes</th>
                <th>Flags</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr><td colSpan={9}><p className={s.empty}>No colleges match these filters.</p></td></tr>
              ) : rows.map((c) => (
                <tr key={c.id}>
                  <td>
                    <div className={s.nameCell}>
                      <strong>{c.name}</strong>
                      <span>{c.slug}</span>
                    </div>
                  </td>
                  <td>{c.city}, {c.state}</td>
                  <td>{c.streamKey}</td>
                  <td>{c.ownership}</td>
                  <td className="num">{c.nirf || "—"}</td>
                  <td className="num">{c.rating.toFixed(1)}</td>
                  <td className="num">{c.programmes.length}</td>
                  <td>
                    <div className={s.rowActions}>
                      {c.sponsored && <Badge tone="amber" shape="pill">Sponsored</Badge>}
                      <Badge tone={c.active ? "green" : "red"} shape="pill">{c.active ? "Active" : "Inactive"}</Badge>
                    </div>
                  </td>
                  <td>
                    <div className={s.rowActions}>
                      <Button size="sm" variant="ghost" onClick={() => openForm(c)}>Edit</Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
