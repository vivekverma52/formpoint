"use client";

import { useState, type FormEvent } from "react";
import { Button, Input, Select, useToast } from "@/components/ui";
import { useOwnerDrawer } from "../DrawerProvider";
import { useContent } from "./ContentStore";
import type { ContentScholarship } from "./dummy-content";
import s from "../dashboard.module.css";

export function ScholarshipForm({ initial }: { initial?: ContentScholarship }) {
  const { upsertScholarship } = useContent();
  const { closeDrawer } = useOwnerDrawer();
  const { show } = useToast();
  const [loading, setLoading] = useState(false);

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const name = String(fd.get("name") || "").trim();
    if (!name) { show("Name is required.", "red"); return; }
    setLoading(true);
    upsertScholarship({
      id: initial?.id,
      name,
      by: String(fd.get("by") || "").trim(),
      amount: String(fd.get("amount") || "").trim(),
      per: String(fd.get("per") || "").trim(),
      eligibility: String(fd.get("eligibility") || "").trim(),
      active: String(fd.get("active")) === "true",
    });
    show(initial ? "Scholarship updated." : "Scholarship created.", "green");
    setLoading(false);
    closeDrawer();
  };

  return (
    <form className={s.drawerForm} onSubmit={onSubmit}>
      <div className={s.formGrid}>
        <Input className={s.full} label="Name" name="name" defaultValue={initial?.name} required />
        <Input label="Provider" name="by" defaultValue={initial?.by} />
        <Input label="Amount" name="amount" defaultValue={initial?.amount} placeholder="₹50,000" />
        <Input label="Per" name="per" defaultValue={initial?.per} placeholder="/ yr" />
        <Select label="Status" name="active" defaultValue={initial?.active === false ? "false" : "true"} options={[{ value: "true", label: "Active" }, { value: "false", label: "Inactive" }]} />
        <Input className={s.full} label="Eligibility" name="eligibility" defaultValue={initial?.eligibility} />
      </div>
      <div className={s.formActions}>
        <Button type="button" variant="ghost" onClick={closeDrawer}>Cancel</Button>
        <Button type="submit" variant="primary" loading={loading}>{initial ? "Save" : "Create"}</Button>
      </div>
    </form>
  );
}
