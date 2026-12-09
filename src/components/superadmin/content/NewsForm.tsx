"use client";

import { useState, type FormEvent } from "react";
import { Button, Input, Select, useToast } from "@/components/ui";
import { useOwnerDrawer } from "../DrawerProvider";
import { useContent } from "./ContentStore";
import type { ContentNews } from "./dummy-content";
import s from "../dashboard.module.css";

export function NewsForm({ initial }: { initial?: ContentNews }) {
  const { upsertNews, state } = useContent();
  const { closeDrawer } = useOwnerDrawer();
  const { show } = useToast();
  const [loading, setLoading] = useState(false);

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const slug = String(fd.get("slug") || "").trim();
    const title = String(fd.get("title") || "").trim();
    if (!slug || !title) { show("Slug and title are required.", "red"); return; }
    if (state.news.some((n) => n.slug === slug && n.id !== initial?.id)) {
      show("A news item with this slug already exists.", "red");
      return;
    }
    setLoading(true);
    upsertNews({
      id: initial?.id,
      slug,
      title,
      category: String(fd.get("category") || "").trim() || "Guides",
      body: String(fd.get("body") || "").trim(),
      date: String(fd.get("date") || "").trim() || new Date().toISOString().slice(0, 10),
      live: String(fd.get("live")) === "true",
      published: String(fd.get("published")) === "true",
    });
    show(initial ? "News updated." : "News created.", "green");
    setLoading(false);
    closeDrawer();
  };

  return (
    <form className={s.drawerForm} onSubmit={onSubmit}>
      <div className={s.formGrid}>
        <Input className={s.full} label="Title" name="title" defaultValue={initial?.title} required />
        <Input label="Slug" name="slug" defaultValue={initial?.slug} required />
        <Input label="Category" name="category" defaultValue={initial?.category} />
        <Input label="Date" name="date" type="date" defaultValue={initial?.date} />
        <Select label="Live badge" name="live" defaultValue={initial?.live ? "true" : "false"} options={[{ value: "false", label: "Off" }, { value: "true", label: "Live" }]} />
        <Select label="Published" name="published" defaultValue={initial?.published === false ? "false" : "true"} options={[{ value: "true", label: "Published" }, { value: "false", label: "Draft" }]} />
        <Input className={s.full} label="Body" name="body" defaultValue={initial?.body} hint="Plain text for now" />
      </div>
      <div className={s.formActions}>
        <Button type="button" variant="ghost" onClick={closeDrawer}>Cancel</Button>
        <Button type="submit" variant="primary" loading={loading}>{initial ? "Save" : "Create"}</Button>
      </div>
    </form>
  );
}
