"use client";

import { useState, type FormEvent } from "react";
import { Button, Input, Select, useToast } from "@/components/ui";
import { useOwnerDrawer } from "../DrawerProvider";
import { useContent } from "./ContentStore";
import type { ContentExam } from "./dummy-content";
import s from "../dashboard.module.css";

export function ExamForm({ initial }: { initial?: ContentExam }) {
  const { upsertExam, state } = useContent();
  const { closeDrawer } = useOwnerDrawer();
  const { show } = useToast();
  const [loading, setLoading] = useState(false);

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const key = String(fd.get("key") || "").trim();
    const fullName = String(fd.get("fullName") || "").trim();
    if (!key || !fullName) { show("Key and full name are required.", "red"); return; }
    if (state.exams.some((x) => x.key === key && x.id !== initial?.id)) {
      show("An exam with this key already exists.", "red");
      return;
    }
    setLoading(true);
    upsertExam({
      id: initial?.id,
      key,
      fullName,
      conductedBy: String(fd.get("conductedBy") || "").trim(),
      date: String(fd.get("date") || "").trim(),
      unit: String(fd.get("unit") || "rank") as ContentExam["unit"],
      acceptedBy: Number(fd.get("acceptedBy")) || 0,
      active: String(fd.get("active")) === "true",
    });
    show(initial ? "Exam updated." : "Exam created.", "green");
    setLoading(false);
    closeDrawer();
  };

  return (
    <form className={s.drawerForm} onSubmit={onSubmit}>
      <div className={s.formGrid}>
        <Input label="Key" name="key" defaultValue={initial?.key} required placeholder="JEE Main" />
        <Input label="Date" name="date" type="date" defaultValue={initial?.date} />
        <Input className={s.full} label="Full name" name="fullName" defaultValue={initial?.fullName} required />
        <Input label="Conducted by" name="conductedBy" defaultValue={initial?.conductedBy} />
        <Input label="Accepted by (#)" name="acceptedBy" type="number" defaultValue={initial?.acceptedBy ?? 0} />
        <Select label="Unit" name="unit" defaultValue={initial?.unit ?? "rank"} options={[{ value: "rank", label: "Rank" }, { value: "pct", label: "Percentile" }, { value: "score", label: "Score" }]} />
        <Select label="Status" name="active" defaultValue={initial?.active === false ? "false" : "true"} options={[{ value: "true", label: "Active" }, { value: "false", label: "Inactive" }]} />
      </div>
      <div className={s.formActions}>
        <Button type="button" variant="ghost" onClick={closeDrawer}>Cancel</Button>
        <Button type="submit" variant="primary" loading={loading}>{initial ? "Save" : "Create"}</Button>
      </div>
    </form>
  );
}

export function DeadlineForm({ initial }: { initial?: import("./dummy-content").ContentDeadline }) {
  const { upsertDeadline, state } = useContent();
  const { closeDrawer } = useOwnerDrawer();
  const { show } = useToast();
  const [loading, setLoading] = useState(false);

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const title = String(fd.get("title") || "").trim();
    if (!title) { show("Title is required.", "red"); return; }
    setLoading(true);
    upsertDeadline({
      id: initial?.id,
      title,
      by: String(fd.get("by") || "").trim(),
      date: String(fd.get("date") || "").trim(),
      exam: String(fd.get("exam") || "").trim(),
      active: String(fd.get("active")) === "true",
    });
    show(initial ? "Deadline updated." : "Deadline created.", "green");
    setLoading(false);
    closeDrawer();
  };

  return (
    <form className={s.drawerForm} onSubmit={onSubmit}>
      <div className={s.formGrid}>
        <Input className={s.full} label="Title" name="title" defaultValue={initial?.title} required />
        <Input label="By" name="by" defaultValue={initial?.by} />
        <Input label="Date" name="date" type="date" defaultValue={initial?.date} />
        <Select
          label="Exam"
          name="exam"
          defaultValue={initial?.exam ?? state.exams[0]?.key}
          options={state.exams.map((e) => ({ value: e.key, label: e.key }))}
        />
        <Select label="Status" name="active" defaultValue={initial?.active === false ? "false" : "true"} options={[{ value: "true", label: "Active" }, { value: "false", label: "Inactive" }]} />
      </div>
      <div className={s.formActions}>
        <Button type="button" variant="ghost" onClick={closeDrawer}>Cancel</Button>
        <Button type="submit" variant="primary" loading={loading}>{initial ? "Save" : "Create"}</Button>
      </div>
    </form>
  );
}
