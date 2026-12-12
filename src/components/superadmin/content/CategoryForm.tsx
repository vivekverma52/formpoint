"use client";

import { useState, type FormEvent } from "react";
import { Button, Input, Select, useToast } from "@/components/ui";
import { useOwnerDrawer } from "../DrawerProvider";
import { useContent } from "./ContentStore";
import { newId, type ContentCategory, type ContentCategoryItem } from "./dummy-content";
import s from "../dashboard.module.css";

function parseItems(raw: string, prefix: string): ContentCategoryItem[] {
  return raw
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line, i) => {
      const [label, note, href] = line.split("|").map((x) => x.trim());
      return {
        id: newId(`${prefix}_${i}`),
        label: label || "Item",
        note: note || undefined,
        href: href || undefined,
      };
    });
}

function itemsToText(items: ContentCategoryItem[]) {
  return items.map((it) => [it.label, it.note ?? "", it.href ?? ""].join(" | ")).join("\n");
}

export function CategoryForm({ initial }: { initial?: ContentCategory }) {
  const { upsertCategory, state } = useContent();
  const { closeDrawer } = useOwnerDrawer();
  const { show } = useToast();
  const [loading, setLoading] = useState(false);

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const slug = String(fd.get("slug") || "").trim();
    const label = String(fd.get("label") || "").trim();
    if (!slug || !label) { show("Slug and label are required.", "red"); return; }
    if (state.categories.some((c) => c.slug === slug && c.id !== initial?.id)) {
      show("A category with this slug already exists.", "red");
      return;
    }
    setLoading(true);
    upsertCategory({
      id: initial?.id,
      slug,
      label,
      description: String(fd.get("description") || "").trim(),
      counselling: parseItems(String(fd.get("counselling") || ""), "counselling"),
      colleges: parseItems(String(fd.get("colleges") || ""), "colleges"),
      courses: parseItems(String(fd.get("courses") || ""), "courses"),
      forms: parseItems(String(fd.get("forms") || ""), "forms"),
      active: String(fd.get("active")) === "true",
    });
    show(initial ? "Category updated." : "Category created.", "green");
    setLoading(false);
    closeDrawer();
  };

  return (
    <form className={s.drawerForm} onSubmit={onSubmit}>
      <div className={s.formGrid}>
        <Input className={s.full} label="Label" name="label" defaultValue={initial?.label} required />
        <Input label="Slug" name="slug" defaultValue={initial?.slug} required />
        <Select label="Status" name="active" defaultValue={initial?.active === false ? "false" : "true"} options={[{ value: "true", label: "Active" }, { value: "false", label: "Inactive" }]} />
        <Input className={s.full} label="Description" name="description" defaultValue={initial?.description} />
        <p className={s.sectionTitle}>Section items (one per line: label | note | href)</p>
        <Input className={s.full} label="Courses" name="courses" defaultValue={initial ? itemsToText(initial.courses) : ""} />
        <Input className={s.full} label="Forms" name="forms" defaultValue={initial ? itemsToText(initial.forms) : ""} />
        <Input className={s.full} label="Counselling" name="counselling" defaultValue={initial ? itemsToText(initial.counselling) : ""} />
        <Input className={s.full} label="Colleges" name="colleges" defaultValue={initial ? itemsToText(initial.colleges) : ""} />
      </div>
      <div className={s.formActions}>
        <Button type="button" variant="ghost" onClick={closeDrawer}>Cancel</Button>
        <Button type="submit" variant="primary" loading={loading}>{initial ? "Save" : "Create"}</Button>
      </div>
    </form>
  );
}
