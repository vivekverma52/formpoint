"use client";

import { useState, type FormEvent } from "react";
import { Button, Input, Select, useToast } from "@/components/ui";
import { useOwnerDrawer } from "../DrawerProvider";
import { useContent } from "./ContentStore";
import type { HomeSection } from "./dummy-content";
import s from "../dashboard.module.css";

export function HomeHeroForm() {
  const { state, setHome } = useContent();
  const { closeDrawer } = useOwnerDrawer();
  const { show } = useToast();
  const [loading, setLoading] = useState(false);

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setLoading(true);
    setHome({
      ...state.home,
      tickerText: String(fd.get("tickerText") || "").trim(),
      tickerCtaLabel: String(fd.get("tickerCtaLabel") || "").trim(),
      heroLine1: String(fd.get("heroLine1") || "").trim(),
      heroLine2: String(fd.get("heroLine2") || "").trim(),
    });
    show("Home hero updated.", "green");
    setLoading(false);
    closeDrawer();
  };

  return (
    <form className={s.drawerForm} onSubmit={onSubmit}>
      <div className={s.formGrid}>
        <Input className={s.full} label="Ticker text" name="tickerText" defaultValue={state.home.tickerText} required />
        <Input className={s.full} label="Ticker CTA label" name="tickerCtaLabel" defaultValue={state.home.tickerCtaLabel} required />
        <Input className={s.full} label="Hero line 1" name="heroLine1" defaultValue={state.home.heroLine1} required />
        <Input className={s.full} label="Hero line 2" name="heroLine2" defaultValue={state.home.heroLine2} required />
      </div>
      <div className={s.formActions}>
        <Button type="button" variant="ghost" onClick={closeDrawer}>Cancel</Button>
        <Button type="submit" variant="primary" loading={loading}>Save</Button>
      </div>
    </form>
  );
}

export function HomeSectionForm({ section }: { section: HomeSection }) {
  const { state, setHome } = useContent();
  const { closeDrawer } = useOwnerDrawer();
  const { show } = useToast();
  const [loading, setLoading] = useState(false);

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setLoading(true);
    setHome({
      ...state.home,
      sections: state.home.sections.map((sec) =>
        sec.id === section.id
          ? {
              ...sec,
              title: String(fd.get("title") || "").trim() || sec.title,
              visible: String(fd.get("visible")) === "true",
              sortOrder: Number(fd.get("sortOrder")) || sec.sortOrder,
            }
          : sec,
      ).sort((a, b) => a.sortOrder - b.sortOrder),
    });
    show("Section updated.", "green");
    setLoading(false);
    closeDrawer();
  };

  return (
    <form className={s.drawerForm} onSubmit={onSubmit}>
      <div className={s.formGrid}>
        <Input className={s.full} label="Title" name="title" defaultValue={section.title} required />
        <Input label="Sort order" name="sortOrder" type="number" defaultValue={section.sortOrder} />
        <Select
          label="Visible"
          name="visible"
          defaultValue={section.visible ? "true" : "false"}
          options={[
            { value: "true", label: "Visible" },
            { value: "false", label: "Hidden" },
          ]}
        />
      </div>
      <div className={s.formActions}>
        <Button type="button" variant="ghost" onClick={closeDrawer}>Cancel</Button>
        <Button type="submit" variant="primary" loading={loading}>Save section</Button>
      </div>
    </form>
  );
}
