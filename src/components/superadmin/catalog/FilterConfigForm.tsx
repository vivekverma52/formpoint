"use client";

import { useState, type FormEvent } from "react";
import { Button, Input, useToast } from "@/components/ui";
import { useOwnerDrawer } from "../DrawerProvider";
import { useCatalog } from "./CatalogStore";
import type { CatalogFeeBand } from "./dummy-catalog";
import s from "../dashboard.module.css";

export function FeeBandForm({ initial }: { initial?: CatalogFeeBand }) {
  const { upsertFeeBand, state } = useCatalog();
  const { closeDrawer } = useOwnerDrawer();
  const { show } = useToast();
  const [loading, setLoading] = useState(false);

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const id = String(fd.get("id") || "").trim();
    const label = String(fd.get("label") || "").trim();
    const min = Number(fd.get("min"));
    const maxRaw = String(fd.get("max") || "").trim();
    const max = maxRaw === "" ? null : Number(maxRaw);
    if (!id || !label || Number.isNaN(min) || (max !== null && Number.isNaN(max))) {
      show("Id, label, and valid min/max are required.", "red");
      return;
    }
    if (!initial && state.filters.feeBands.some((b) => b.id === id)) {
      show("A fee band with this id already exists.", "red");
      return;
    }
    setLoading(true);
    upsertFeeBand({ id, label, min, max });
    show(initial ? "Fee band updated." : "Fee band created.", "green");
    setLoading(false);
    closeDrawer();
  };

  return (
    <form className={s.drawerForm} onSubmit={onSubmit} noValidate>
      <div className={s.formGrid}>
        <Input label="Id" name="id" required defaultValue={initial?.id} placeholder="e.g. 2-3" disabled={Boolean(initial)} />
        <Input label="Label" name="label" required defaultValue={initial?.label} placeholder="₹2L – 3L" />
        <Input label="Min (₹)" name="min" type="number" required defaultValue={initial?.min ?? 0} />
        <Input label="Max (₹)" name="max" type="number" defaultValue={initial?.max ?? ""} hint="Leave empty for no upper bound" />
      </div>
      <div className={s.formActions}>
        <Button type="button" variant="ghost" onClick={closeDrawer}>Cancel</Button>
        <Button type="submit" variant="primary" loading={loading}>{initial ? "Save band" : "Create band"}</Button>
      </div>
    </form>
  );
}

export function StepsForm({ kind }: { kind: "package" | "rating" }) {
  const { setFilters, state } = useCatalog();
  const { closeDrawer } = useOwnerDrawer();
  const { show } = useToast();
  const [loading, setLoading] = useState(false);
  const current = kind === "package" ? state.filters.packageSteps : state.filters.ratingSteps;

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const raw = String(fd.get("steps") || "");
    const steps = raw
      .split(/[,\s]+/)
      .map((x) => Number(x))
      .filter((n) => !Number.isNaN(n) && n > 0);
    if (!steps.length) {
      show("Enter at least one number.", "red");
      return;
    }
    setLoading(true);
    setFilters({
      ...state.filters,
      ...(kind === "package" ? { packageSteps: steps } : { ratingSteps: steps }),
    });
    show(`${kind === "package" ? "Package" : "Rating"} steps updated.`, "green");
    setLoading(false);
    closeDrawer();
  };

  return (
    <form className={s.drawerForm} onSubmit={onSubmit} noValidate>
      <div className={s.formGrid}>
        <Input
          className={s.full}
          label={kind === "package" ? "Package steps (LPA)" : "Rating steps"}
          name="steps"
          required
          defaultValue={current.join(", ")}
          hint="Comma-separated numbers, e.g. 30, 20, 10"
        />
      </div>
      <div className={s.formActions}>
        <Button type="button" variant="ghost" onClick={closeDrawer}>Cancel</Button>
        <Button type="submit" variant="primary" loading={loading}>Save steps</Button>
      </div>
    </form>
  );
}
