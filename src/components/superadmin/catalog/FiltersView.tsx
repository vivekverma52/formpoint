"use client";

import { Badge, Button } from "@/components/ui";
import { useOwnerDrawer } from "../DrawerProvider";
import { useCatalog } from "./CatalogStore";
import type { CatalogFeeBand } from "./dummy-catalog";
import { FeeBandForm, StepsForm } from "./FilterConfigForm";
import s from "../dashboard.module.css";

function formatBound(n: number) {
  if (n >= 1e5) return `₹${(n / 1e5).toFixed(n % 1e5 === 0 ? 0 : 1)}L`;
  return `₹${n.toLocaleString("en-IN")}`;
}

export function FiltersView() {
  const { state, removeFeeBand } = useCatalog();
  const { openDrawer } = useOwnerDrawer();

  const openBand = (initial?: CatalogFeeBand) => {
    openDrawer({
      title: initial ? "Edit fee band" : "Add fee band",
      eyebrow: "Filters",
      description: "Bands drive Explore fee links and college admin filters.",
      width: 440,
      content: <FeeBandForm initial={initial} />,
    });
  };

  const openSteps = (kind: "package" | "rating") => {
    openDrawer({
      title: kind === "package" ? "Edit package steps" : "Edit rating steps",
      eyebrow: "Filters",
      width: 440,
      content: <StepsForm kind={kind} />,
    });
  };

  return (
    <>
      <div className={s.lead}>
        <div>
          <h2>Filter bands</h2>
          <p>Configure fee, package, and rating options used by Explore and catalog college filters.</p>
        </div>
        <div className={s.actions}>
          <Button variant="primary" onClick={() => openBand()}>Add fee band</Button>
        </div>
      </div>

      <div className={s.card}>
        <div className={s.cardHead}>
          <h3>Fee bands</h3>
        </div>
        <div className={s.tableWrap}>
          <table className={s.table}>
            <thead>
              <tr>
                <th>Id</th>
                <th>Label</th>
                <th>Range</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {state.filters.feeBands.map((b) => (
                <tr key={b.id}>
                  <td className="num">{b.id}</td>
                  <td>{b.label}</td>
                  <td>{formatBound(b.min)} – {b.max === null ? "∞" : formatBound(b.max)}</td>
                  <td>
                    <div className={s.rowActions}>
                      <Button size="sm" variant="ghost" onClick={() => openBand(b)}>Edit</Button>
                      <Button size="sm" variant="danger" onClick={() => removeFeeBand(b.id)}>Remove</Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className={s.grid2}>
        <section className={s.card}>
          <div className={s.cardHead}>
            <h3>Package steps (LPA)</h3>
            <Button size="sm" variant="ghost" onClick={() => openSteps("package")}>Edit</Button>
          </div>
          <div className={s.chips}>
            {state.filters.packageSteps.map((n) => (
              <Badge key={n} tone="blue" shape="pill">{n}+ LPA</Badge>
            ))}
          </div>
        </section>
        <section className={s.card}>
          <div className={s.cardHead}>
            <h3>Rating steps</h3>
            <Button size="sm" variant="ghost" onClick={() => openSteps("rating")}>Edit</Button>
          </div>
          <div className={s.chips}>
            {state.filters.ratingSteps.map((n) => (
              <Badge key={n} tone="amber" shape="pill">{n}+ ★</Badge>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
