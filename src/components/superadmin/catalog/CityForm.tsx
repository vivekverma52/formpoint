"use client";

import { useState, type FormEvent } from "react";
import { Button, Input, Select, useToast } from "@/components/ui";
import { useOwnerDrawer } from "../DrawerProvider";
import { useCatalog } from "./CatalogStore";
import type { CatalogCity } from "./dummy-catalog";
import s from "../dashboard.module.css";

export function CityForm({ initial }: { initial?: CatalogCity }) {
  const { upsertCity, state } = useCatalog();
  const { closeDrawer } = useOwnerDrawer();
  const { show } = useToast();
  const [loading, setLoading] = useState(false);

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const name = String(fd.get("name") || "").trim();
    const slug = String(fd.get("slug") || "").trim();
    const code = String(fd.get("code") || "").trim();
    if (!name || !slug || !code) {
      show("Name, slug, and code are required.", "red");
      return;
    }
    if (state.cities.some((x) => x.slug === slug && x.id !== initial?.id)) {
      show("A city with this slug already exists.", "red");
      return;
    }
    setLoading(true);
    upsertCity({
      id: initial?.id,
      name,
      slug,
      code,
      pin: String(fd.get("pin") || "").trim() || undefined,
      active: String(fd.get("active")) === "true",
    });
    show(initial ? "City updated." : "City created.", "green");
    setLoading(false);
    closeDrawer();
  };

  return (
    <form className={s.drawerForm} onSubmit={onSubmit} noValidate>
      <div className={s.formGrid}>
        <Input className={s.full} label="Name" name="name" required defaultValue={initial?.name} placeholder="Bengaluru" />
        <Input label="Slug" name="slug" required defaultValue={initial?.slug} placeholder="bengaluru" />
        <Input label="State code" name="code" required defaultValue={initial?.code} placeholder="KA" />
        <Input label="PIN" name="pin" defaultValue={initial?.pin} placeholder="560001" />
        <Select
          label="Status"
          name="active"
          defaultValue={initial?.active === false ? "false" : "true"}
          options={[
            { value: "true", label: "Active" },
            { value: "false", label: "Inactive" },
          ]}
        />
      </div>
      <div className={s.formActions}>
        <Button type="button" variant="ghost" onClick={closeDrawer}>Cancel</Button>
        <Button type="submit" variant="primary" loading={loading}>{initial ? "Save city" : "Create city"}</Button>
      </div>
    </form>
  );
}
