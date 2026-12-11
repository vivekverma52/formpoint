"use client";

import { useState, type FormEvent } from "react";
import { Button, Input, Select, useToast } from "@/components/ui";
import { useOwnerDrawer } from "../DrawerProvider";
import { useCatalog } from "./CatalogStore";
import type { CatalogStream } from "./dummy-catalog";
import s from "../dashboard.module.css";

export function StreamForm({ initial }: { initial?: CatalogStream }) {
  const { upsertStream, state } = useCatalog();
  const { closeDrawer } = useOwnerDrawer();
  const { show } = useToast();
  const [loading, setLoading] = useState(false);

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const key = String(fd.get("key") || "").trim();
    const label = String(fd.get("label") || "").trim();
    if (!key || !label) {
      show("Key and label are required.", "red");
      return;
    }
    if (state.streams.some((x) => x.key === key && x.id !== initial?.id)) {
      show("A stream with this key already exists.", "red");
      return;
    }
    setLoading(true);
    upsertStream({
      id: initial?.id,
      key,
      label,
      sortOrder: Number(fd.get("sortOrder")) || (initial?.sortOrder ?? state.streams.length + 1),
      active: String(fd.get("active")) === "true",
    });
    show(initial ? "Stream updated." : "Stream created.", "green");
    setLoading(false);
    closeDrawer();
  };

  return (
    <form className={s.drawerForm} onSubmit={onSubmit} noValidate>
      <div className={s.formGrid}>
        <Input className={s.full} label="Label" name="label" required defaultValue={initial?.label} placeholder="e.g. Engineering" />
        <Input label="Key" name="key" required defaultValue={initial?.key} placeholder="e.g. Engineering" hint="Stable id used in filters" />
        <Input label="Sort order" name="sortOrder" type="number" defaultValue={initial?.sortOrder ?? state.streams.length + 1} />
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
        <Button type="submit" variant="primary" loading={loading}>{initial ? "Save stream" : "Create stream"}</Button>
      </div>
    </form>
  );
}
