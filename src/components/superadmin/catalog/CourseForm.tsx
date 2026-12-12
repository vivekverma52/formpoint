"use client";

import { useState, type FormEvent } from "react";
import { Button, Input, Select, useToast } from "@/components/ui";
import { useOwnerDrawer } from "../DrawerProvider";
import { useCatalog } from "./CatalogStore";
import type { CatalogCourse } from "./dummy-catalog";
import s from "../dashboard.module.css";

export function CourseForm({ initial }: { initial?: CatalogCourse }) {
  const { upsertCourse, state } = useCatalog();
  const { closeDrawer } = useOwnerDrawer();
  const { show } = useToast();
  const [loading, setLoading] = useState(false);

  const streamOptions = state.streams
    .slice()
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((s) => ({ value: s.key, label: s.label }));

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const key = String(fd.get("key") || "").trim();
    const slug = String(fd.get("slug") || "").trim();
    const fullName = String(fd.get("fullName") || "").trim();
    const streamKey = String(fd.get("streamKey") || "").trim();
    if (!key || !slug || !fullName || !streamKey) {
      show("Key, slug, full name, and stream are required.", "red");
      return;
    }
    if (state.courses.some((x) => x.key === key && x.id !== initial?.id)) {
      show("A course with this key already exists.", "red");
      return;
    }
    if (state.courses.some((x) => x.slug === slug && x.id !== initial?.id)) {
      show("A course with this slug already exists.", "red");
      return;
    }
    setLoading(true);
    upsertCourse({
      id: initial?.id,
      key,
      slug,
      fullName,
      duration: String(fd.get("duration") || "").trim() || "—",
      streamKey,
      sortOrder: Number(fd.get("sortOrder")) || (initial?.sortOrder ?? state.courses.length + 1),
      active: String(fd.get("active")) === "true",
    });
    show(initial ? "Course updated." : "Course created.", "green");
    setLoading(false);
    closeDrawer();
  };

  return (
    <form className={s.drawerForm} onSubmit={onSubmit} noValidate>
      <div className={s.formGrid}>
        <Input label="Key" name="key" required defaultValue={initial?.key} placeholder="e.g. B.Tech" />
        <Input label="Slug" name="slug" required defaultValue={initial?.slug} placeholder="e.g. btech" hint="Used in SEO URLs" />
        <Input className={s.full} label="Full name" name="fullName" required defaultValue={initial?.fullName} placeholder="Bachelor of Technology" />
        <Input label="Duration" name="duration" defaultValue={initial?.duration} placeholder="4 yrs" />
        <Select
          label="Stream"
          name="streamKey"
          required
          defaultValue={initial?.streamKey ?? streamOptions[0]?.value}
          options={streamOptions.length ? streamOptions : [{ value: "", label: "No streams yet" }]}
        />
        <Input label="Sort order" name="sortOrder" type="number" defaultValue={initial?.sortOrder ?? state.courses.length + 1} />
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
        <Button type="submit" variant="primary" loading={loading}>{initial ? "Save course" : "Create course"}</Button>
      </div>
    </form>
  );
}
