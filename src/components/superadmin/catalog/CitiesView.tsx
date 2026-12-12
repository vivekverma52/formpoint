"use client";

import { useMemo, useState } from "react";
import { Badge, Button } from "@/components/ui";
import { useOwnerDrawer } from "../DrawerProvider";
import { useCatalog } from "./CatalogStore";
import type { CatalogCity } from "./dummy-catalog";
import { CityForm } from "./CityForm";
import s from "../dashboard.module.css";

export function CitiesView() {
  const { state } = useCatalog();
  const { openDrawer } = useOwnerDrawer();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<"all" | "active" | "inactive">("all");

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return state.cities.filter((r) => {
      if (status === "active" && !r.active) return false;
      if (status === "inactive" && r.active) return false;
      if (!needle) return true;
      return [r.name, r.slug, r.code].some((v) => v.toLowerCase().includes(needle));
    });
  }, [state.cities, q, status]);

  const openForm = (initial?: CatalogCity) => {
    openDrawer({
      title: initial ? "Edit city" : "Add city",
      eyebrow: "Catalog",
      description: "Cities power Explore city links and listing filters.",
      width: 440,
      content: <CityForm initial={initial} />,
    });
  };

  return (
    <>
      <div className={s.lead}>
        <div>
          <h2>Cities</h2>
          <p>Reference cities for MegaMenu and college filters.</p>
        </div>
        <div className={s.actions}>
          <Button variant="primary" onClick={() => openForm()}>Add city</Button>
        </div>
      </div>

      <div className={s.card}>
        <div className={s.toolbar}>
          <input className={s.search} type="search" placeholder="Search cities…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search cities" />
          <select className={s.filter} value={status} onChange={(e) => setStatus(e.target.value as typeof status)} aria-label="Status">
            <option value="all">All statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>
        <div className={s.tableWrap}>
          <table className={s.table}>
            <thead>
              <tr>
                <th>City</th>
                <th>Slug</th>
                <th>Code</th>
                <th>PIN</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr><td colSpan={6}><p className={s.empty}>No cities match.</p></td></tr>
              ) : rows.map((r) => (
                <tr key={r.id}>
                  <td><strong>{r.name}</strong></td>
                  <td className="num">{r.slug}</td>
                  <td>{r.code}</td>
                  <td className="num">{r.pin ?? "—"}</td>
                  <td><Badge tone={r.active ? "green" : "red"} shape="pill">{r.active ? "Active" : "Inactive"}</Badge></td>
                  <td><div className={s.rowActions}><Button size="sm" variant="ghost" onClick={() => openForm(r)}>Edit</Button></div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
