"use client";

import { useState, type FormEvent } from "react";
import { Button, Input, Select, useToast } from "@/components/ui";
import { useOwnerDrawer } from "../DrawerProvider";
import { useCatalog } from "./CatalogStore";
import type { CatalogCollege, CatalogProgramme } from "./dummy-catalog";
import s from "../dashboard.module.css";

function emptyProg(): CatalogProgramme {
  return { label: "", courseKey: "", feePerYear: 0, durationYears: 4, intake: 60 };
}

export function CollegeForm({ initial }: { initial?: CatalogCollege }) {
  const { upsertCollege, state } = useCatalog();
  const { closeDrawer } = useOwnerDrawer();
  const { show } = useToast();
  const [loading, setLoading] = useState(false);
  const [programmes, setProgrammes] = useState<CatalogProgramme[]>(
    initial?.programmes?.length ? initial.programmes.map((p) => ({ ...p })) : [emptyProg()],
  );

  const streamOptions = state.streams.map((st) => ({ value: st.key, label: st.label }));
  const courseOptions = state.courses.map((c) => ({ value: c.key, label: `${c.key} · ${c.streamKey}` }));
  const cityOptions = state.cities.filter((c) => c.active).map((c) => ({ value: c.name, label: c.name }));

  const updateProg = (i: number, patch: Partial<CatalogProgramme>) => {
    setProgrammes((rows) => rows.map((r, idx) => (idx === i ? { ...r, ...patch } : r)));
  };

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const name = String(fd.get("name") || "").trim();
    const slug = String(fd.get("slug") || "").trim();
    const fullName = String(fd.get("fullName") || "").trim();
    const short = String(fd.get("short") || "").trim();
    const city = String(fd.get("city") || "").trim();
    const stateName = String(fd.get("state") || "").trim();
    const streamKey = String(fd.get("streamKey") || "").trim();
    if (!name || !slug || !fullName || !city || !stateName || !streamKey) {
      show("Name, slug, full name, city, state, and stream are required.", "red");
      return;
    }
    if (state.colleges.some((x) => x.slug === slug && x.id !== initial?.id)) {
      show("A college with this slug already exists.", "red");
      return;
    }
    const cleanProgs = programmes.filter((p) => p.label.trim() && p.courseKey);
    if (!cleanProgs.length) {
      show("Add at least one programme with label and course.", "red");
      return;
    }

    const exam = String(fd.get("cutoffExam") || "").trim();
    const closeRaw = String(fd.get("cutoffClose") || "").trim();
    const cutoff = exam && closeRaw
      ? {
          exam,
          close: Number(closeRaw),
          unit: String(fd.get("cutoffUnit") || "rank") as "rank" | "pct" | "score",
        }
      : null;

    const recruiters = String(fd.get("recruiters") || "")
      .split(",")
      .map((x) => x.trim())
      .filter(Boolean);

    setLoading(true);
    upsertCollege({
      id: initial?.id,
      slug,
      name,
      fullName,
      short: short || name.slice(0, 8).toUpperCase(),
      city,
      state: stateName,
      established: Number(fd.get("established")) || new Date().getFullYear(),
      ownership: String(fd.get("ownership")) === "Private" ? "Private" : "Government",
      streamKey,
      nirf: Number(fd.get("nirf")) || 0,
      rating: Number(fd.get("rating")) || 0,
      ratingCount: Number(fd.get("ratingCount")) || 0,
      highestLpa: String(fd.get("highestLpa") || "").trim() === "" ? null : Number(fd.get("highestLpa")),
      averageLpa: String(fd.get("averageLpa") || "").trim() === "" ? null : Number(fd.get("averageLpa")),
      placedPct: String(fd.get("placedPct") || "").trim() === "" ? null : Number(fd.get("placedPct")),
      programmes: cleanProgs,
      cutoff,
      recruiters,
      sponsored: String(fd.get("sponsored")) === "true",
      updatedAt: new Date().toISOString().slice(0, 10),
      source: String(fd.get("source") || "").trim() || "Super Admin",
      active: String(fd.get("active")) === "true",
    });
    show(initial ? "College updated." : "College created.", "green");
    setLoading(false);
    closeDrawer();
  };

  return (
    <form className={s.drawerForm} onSubmit={onSubmit} noValidate>
      <div className={s.formGrid}>
        <p className={s.sectionTitle}>Identity</p>
        <Input label="Name" name="name" required defaultValue={initial?.name} />
        <Input label="Short" name="short" defaultValue={initial?.short} placeholder="IITM" />
        <Input className={s.full} label="Full name" name="fullName" required defaultValue={initial?.fullName} />
        <Input className={s.full} label="Slug" name="slug" required defaultValue={initial?.slug} hint="URL key; changing later needs redirects" />

        <p className={s.sectionTitle}>Location</p>
        <Select
          label="City"
          name="city"
          required
          defaultValue={initial?.city ?? cityOptions[0]?.value}
          options={cityOptions.length ? cityOptions : [{ value: "", label: "Add a city first" }]}
        />
        <Input label="State" name="state" required defaultValue={initial?.state} placeholder="Tamil Nadu" />

        <p className={s.sectionTitle}>Profile</p>
        <Input label="Established" name="established" type="number" defaultValue={initial?.established ?? 2000} />
        <Select
          label="Ownership"
          name="ownership"
          defaultValue={initial?.ownership ?? "Private"}
          options={[
            { value: "Government", label: "Government" },
            { value: "Private", label: "Private" },
          ]}
        />
        <Select
          label="Primary stream"
          name="streamKey"
          required
          defaultValue={initial?.streamKey ?? streamOptions[0]?.value}
          options={streamOptions.length ? streamOptions : [{ value: "", label: "Add a stream first" }]}
        />
        <Select
          label="Sponsored"
          name="sponsored"
          defaultValue={initial?.sponsored ? "true" : "false"}
          options={[
            { value: "false", label: "No" },
            { value: "true", label: "Yes" },
          ]}
        />
        <Select
          label="Status"
          name="active"
          defaultValue={initial?.active === false ? "false" : "true"}
          options={[
            { value: "true", label: "Active" },
            { value: "false", label: "Inactive" },
          ]}
        />

        <p className={s.sectionTitle}>Rankings</p>
        <Input label="NIRF rank" name="nirf" type="number" defaultValue={initial?.nirf ?? 0} />
        <Input label="Rating" name="rating" type="number" step="0.1" defaultValue={initial?.rating ?? 0} />
        <Input label="Rating count" name="ratingCount" type="number" defaultValue={initial?.ratingCount ?? 0} />

        <p className={s.sectionTitle}>Placements</p>
        <Input label="Highest LPA" name="highestLpa" type="number" step="0.1" defaultValue={initial?.highestLpa ?? ""} />
        <Input label="Average LPA" name="averageLpa" type="number" step="0.1" defaultValue={initial?.averageLpa ?? ""} />
        <Input label="Placed %" name="placedPct" type="number" defaultValue={initial?.placedPct ?? ""} />

        <p className={s.sectionTitle}>Cutoff</p>
        <Input label="Exam" name="cutoffExam" defaultValue={initial?.cutoff?.exam} placeholder="JEE Main" />
        <Input label="Close value" name="cutoffClose" type="number" defaultValue={initial?.cutoff?.close ?? ""} />
        <Select
          label="Unit"
          name="cutoffUnit"
          defaultValue={initial?.cutoff?.unit ?? "rank"}
          options={[
            { value: "rank", label: "Rank" },
            { value: "pct", label: "Percentile" },
            { value: "score", label: "Score" },
          ]}
        />

        <p className={s.sectionTitle}>Programmes</p>
        <div className={s.progList}>
          {programmes.map((p, i) => (
            <div key={i} className={s.progRow}>
              <Input label="Label" value={p.label} onChange={(e) => updateProg(i, { label: e.target.value })} hideLabel={i > 0} placeholder="B.Tech – CSE" />
              <Select
                label="Course"
                hideLabel={i > 0}
                value={p.courseKey}
                onChange={(e) => updateProg(i, { courseKey: e.target.value })}
                options={[{ value: "", label: "Select…" }, ...courseOptions]}
              />
              <Input label="Fee / yr" type="number" hideLabel={i > 0} value={p.feePerYear || ""} onChange={(e) => updateProg(i, { feePerYear: Number(e.target.value) || 0 })} />
              <Input label="Years" type="number" hideLabel={i > 0} value={p.durationYears || ""} onChange={(e) => updateProg(i, { durationYears: Number(e.target.value) || 0 })} />
              <Input label="Intake" type="number" hideLabel={i > 0} value={p.intake || ""} onChange={(e) => updateProg(i, { intake: Number(e.target.value) || 0 })} />
              <Button type="button" size="sm" variant="ghost" onClick={() => setProgrammes((rows) => rows.filter((_, idx) => idx !== i))} disabled={programmes.length <= 1}>Remove</Button>
            </div>
          ))}
          <Button type="button" size="sm" variant="outline" onClick={() => setProgrammes((rows) => [...rows, emptyProg()])}>Add programme</Button>
        </div>

        <p className={s.sectionTitle}>Meta</p>
        <Input className={s.full} label="Recruiters" name="recruiters" defaultValue={initial?.recruiters.join(", ")} hint="Comma-separated" />
        <Input className={s.full} label="Source" name="source" defaultValue={initial?.source ?? "Super Admin"} />
      </div>
      <div className={s.formActions}>
        <Button type="button" variant="ghost" onClick={closeDrawer}>Cancel</Button>
        <Button type="submit" variant="primary" loading={loading}>{initial ? "Save college" : "Create college"}</Button>
      </div>
    </form>
  );
}
