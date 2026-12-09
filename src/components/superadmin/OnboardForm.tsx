"use client";

import { useState, type FormEvent } from "react";
import { Button, Input, Select, useToast } from "@/components/ui";
import { useOwnerDrawer } from "./DrawerProvider";
import s from "./dashboard.module.css";

export function OnboardForm({ onDone }: { onDone?: () => void }) {
  const { closeDrawer } = useOwnerDrawer();
  const { show } = useToast();
  const [loading, setLoading] = useState(false);

  const finish = () => {
    closeDrawer();
    onDone?.();
  };

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const name = String(fd.get("name") || "").trim();
    if (!name) {
      show("College name is required.", "red");
      return;
    }
    setLoading(true);
    window.setTimeout(() => {
      show(`${name} queued for onboarding (demo).`, "green");
      setLoading(false);
      finish();
    }, 550);
  };

  return (
    <form className={s.drawerForm} onSubmit={onSubmit} noValidate>
      <div className={s.formGrid}>
        <Input className={s.full} label="College name" name="name" required placeholder="e.g. NIT Trichy" />
        <Input label="College code" name="code" placeholder="e.g. NITT" />
        <Select
          label="Partnership type"
          name="partnership"
          defaultValue="partner"
          options={[
            { value: "partner", label: "Partner college" },
            { value: "pilot", label: "Pilot" },
            { value: "pending", label: "Pending review" },
          ]}
        />
        <Input label="City" name="city" placeholder="City" />
        <Input label="State" name="state" placeholder="State" />
        <Input label="Contact name" name="contactName" placeholder="Primary contact" />
        <Input label="Contact email" name="contactEmail" type="email" placeholder="name@college.edu" />
        <Input label="Contact phone" name="contactPhone" type="tel" placeholder="+91 …" />
        <Input className={s.full} label="Website" name="website" type="url" placeholder="https://" />
        <Input className={s.full} label="Notes" name="notes" placeholder="Internal notes (optional)" />
      </div>
      <div className={s.formActions}>
        <Button type="button" variant="ghost" onClick={finish}>Cancel</Button>
        <Button type="submit" variant="primary" loading={loading}>Onboard college</Button>
      </div>
    </form>
  );
}
