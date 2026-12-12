"use client";

import { useState, type FormEvent } from "react";
import { Button, Input, Select, useToast } from "@/components/ui";
import { useOwnerDrawer } from "../DrawerProvider";
import { useContent } from "./ContentStore";
import type { ToolCardItem } from "./dummy-content";
import s from "../dashboard.module.css";

export function FeaturedListsForm() {
  const { state, setFeatured } = useContent();
  const { closeDrawer } = useOwnerDrawer();
  const { show } = useToast();
  const [loading, setLoading] = useState(false);

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const collegeSlugs = String(fd.get("collegeSlugs") || "")
      .split(/[,\n]+/).map((x) => x.trim()).filter(Boolean);
    const courseTabKeys = String(fd.get("courseTabKeys") || "")
      .split(/[,\n]+/).map((x) => x.trim()).filter(Boolean);
    setLoading(true);
    setFeatured({ ...state.featured, collegeSlugs, courseTabKeys });
    show("Featured lists updated.", "green");
    setLoading(false);
    closeDrawer();
  };

  return (
    <form className={s.drawerForm} onSubmit={onSubmit}>
      <div className={s.formGrid}>
        <Input
          className={s.full}
          label="Featured college slugs"
          name="collegeSlugs"
          defaultValue={state.featured.collegeSlugs.join(", ")}
          hint="Comma-separated slugs for the Top universities rail"
          required
        />
        <Input
          className={s.full}
          label="Course tab keys"
          name="courseTabKeys"
          defaultValue={state.featured.courseTabKeys.join(", ")}
          hint="Comma-separated course keys for home course-wise tabs"
          required
        />
      </div>
      <div className={s.formActions}>
        <Button type="button" variant="ghost" onClick={closeDrawer}>Cancel</Button>
        <Button type="submit" variant="primary" loading={loading}>Save lists</Button>
      </div>
    </form>
  );
}

export function ToolCardForm({ initial }: { initial?: ToolCardItem }) {
  const { upsertTool, state } = useContent();
  const { closeDrawer } = useOwnerDrawer();
  const { show } = useToast();
  const [loading, setLoading] = useState(false);

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const title = String(fd.get("title") || "").trim();
    if (!title) { show("Title is required.", "red"); return; }
    setLoading(true);
    upsertTool({
      id: initial?.id,
      title,
      description: String(fd.get("description") || "").trim(),
      href: String(fd.get("href") || "").trim() || "/",
      icon: String(fd.get("icon") || "").trim() || "target",
      tone: (String(fd.get("tone") || "blue") as ToolCardItem["tone"]),
      sortOrder: Number(fd.get("sortOrder")) || (initial?.sortOrder ?? state.featured.tools.length + 1),
      active: String(fd.get("active")) === "true",
    });
    show(initial ? "Tool card updated." : "Tool card created.", "green");
    setLoading(false);
    closeDrawer();
  };

  return (
    <form className={s.drawerForm} onSubmit={onSubmit}>
      <div className={s.formGrid}>
        <Input className={s.full} label="Title" name="title" defaultValue={initial?.title} required />
        <Input className={s.full} label="Description" name="description" defaultValue={initial?.description} />
        <Input label="Href" name="href" defaultValue={initial?.href} placeholder="/predictor" />
        <Input label="Icon" name="icon" defaultValue={initial?.icon ?? "target"} hint="Icon name from UI set" />
        <Select
          label="Tone"
          name="tone"
          defaultValue={initial?.tone ?? "blue"}
          options={["neutral", "blue", "green", "red", "amber"].map((t) => ({ value: t, label: t }))}
        />
        <Input label="Sort order" name="sortOrder" type="number" defaultValue={initial?.sortOrder ?? state.featured.tools.length + 1} />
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
        <Button type="submit" variant="primary" loading={loading}>{initial ? "Save" : "Create"}</Button>
      </div>
    </form>
  );
}
