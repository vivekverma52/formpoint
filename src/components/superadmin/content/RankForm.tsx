"use client";

import { useState, type FormEvent } from "react";
import { Button, Input, Select, useToast } from "@/components/ui";
import { useOwnerDrawer } from "../DrawerProvider";
import { useContent } from "./ContentStore";
import type { CollegeRankRow } from "./dummy-content";
import s from "../dashboard.module.css";

export function RankForm({ initial }: { initial?: CollegeRankRow }) {
  const { upsertRank, state } = useContent();
  const { closeDrawer } = useOwnerDrawer();
  const { show } = useToast();
  const [loading, setLoading] = useState(false);

  const agencyOptions = state.rankAgencies.map((a) => ({ value: a.key, label: a.label }));

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const collegeSlug = String(fd.get("collegeSlug") || "").trim();
    const collegeName = String(fd.get("collegeName") || "").trim();
    const agencyKey = String(fd.get("agencyKey") || "").trim();
    const year = Number(fd.get("year")) || new Date().getFullYear();
    const rank = Number(fd.get("rank"));
    if (!collegeSlug || !collegeName || !agencyKey || !rank) {
      show("College, agency, and rank are required.", "red");
      return;
    }
    const dup = state.ranks.some(
      (r) =>
        r.id !== initial?.id &&
        r.collegeSlug === collegeSlug &&
        r.agencyKey === agencyKey &&
        r.year === year,
    );
    if (dup) {
      show("A rank for this college / agency / year already exists.", "red");
      return;
    }
    setLoading(true);
    upsertRank({
      id: initial?.id,
      collegeSlug,
      collegeName,
      agencyKey,
      year,
      rank,
      stream: String(fd.get("stream") || "").trim() || "Engineering",
    });
    show(initial ? "Rank updated." : "Rank added.", "green");
    setLoading(false);
    closeDrawer();
  };

  return (
    <form className={s.drawerForm} onSubmit={onSubmit}>
      <div className={s.formGrid}>
        <Input className={s.full} label="College name" name="collegeName" defaultValue={initial?.collegeName} required />
        <Input label="College slug" name="collegeSlug" defaultValue={initial?.collegeSlug} required />
        <Select label="Agency" name="agencyKey" defaultValue={initial?.agencyKey ?? agencyOptions[0]?.value} options={agencyOptions} />
        <Input label="Year" name="year" type="number" defaultValue={initial?.year ?? 2026} />
        <Input label="Rank" name="rank" type="number" defaultValue={initial?.rank} required />
        <Input label="Stream" name="stream" defaultValue={initial?.stream} />
      </div>
      <div className={s.formActions}>
        <Button type="button" variant="ghost" onClick={closeDrawer}>Cancel</Button>
        <Button type="submit" variant="primary" loading={loading}>{initial ? "Save" : "Create"}</Button>
      </div>
    </form>
  );
}
