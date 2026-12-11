"use client";

import { useMemo } from "react";
import { useCatalog } from "./CatalogStore";
import s from "../dashboard.module.css";

export interface CollegeFilterValue {
  q: string;
  stream: string;
  course: string;
  city: string;
  state: string;
  ownership: string;
  fee: string;
  minPackage: string;
  minRating: string;
  sponsored: string;
  active: string;
}

export const EMPTY_COLLEGE_FILTERS: CollegeFilterValue = {
  q: "",
  stream: "all",
  course: "all",
  city: "all",
  state: "all",
  ownership: "all",
  fee: "all",
  minPackage: "all",
  minRating: "all",
  sponsored: "all",
  active: "all",
};

export function CatalogFilters({
  value,
  onChange,
}: {
  value: CollegeFilterValue;
  onChange: (next: CollegeFilterValue) => void;
}) {
  const { state } = useCatalog();

  const courseOptions = useMemo(() => {
    const list = value.stream === "all"
      ? state.courses
      : state.courses.filter((c) => c.streamKey === value.stream);
    return list.filter((c) => c.active || value.course === c.key);
  }, [state.courses, value.stream, value.course]);

  const states = useMemo(() => {
    const set = new Set(state.colleges.map((c) => c.state));
    return [...set].sort();
  }, [state.colleges]);

  const set = <K extends keyof CollegeFilterValue>(key: K, v: CollegeFilterValue[K]) => {
    const next = { ...value, [key]: v };
    if (key === "stream") next.course = "all";
    onChange(next);
  };

  return (
    <div className={s.filterBar}>
      <div className={s.toolbar}>
        <input
          className={s.search}
          type="search"
          placeholder="Search colleges…"
          value={value.q}
          onChange={(e) => set("q", e.target.value)}
          aria-label="Search colleges"
        />
        <select className={s.filter} value={value.stream} onChange={(e) => set("stream", e.target.value)} aria-label="Stream">
          <option value="all">All streams</option>
          {state.streams.map((st) => <option key={st.id} value={st.key}>{st.label}</option>)}
        </select>
        <select className={s.filter} value={value.course} onChange={(e) => set("course", e.target.value)} aria-label="Course">
          <option value="all">All courses</option>
          {courseOptions.map((c) => <option key={c.id} value={c.key}>{c.key}</option>)}
        </select>
        <select className={s.filter} value={value.city} onChange={(e) => set("city", e.target.value)} aria-label="City">
          <option value="all">All cities</option>
          {state.cities.filter((c) => c.active).map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}
        </select>
        <select className={s.filter} value={value.state} onChange={(e) => set("state", e.target.value)} aria-label="State">
          <option value="all">All states</option>
          {states.map((st) => <option key={st} value={st}>{st}</option>)}
        </select>
        <select className={s.filter} value={value.ownership} onChange={(e) => set("ownership", e.target.value)} aria-label="Ownership">
          <option value="all">All ownership</option>
          <option value="Government">Government</option>
          <option value="Private">Private</option>
        </select>
      </div>
      <div className={s.chips}>
        <button type="button" className={s.chip} data-on={value.fee === "all" ? "true" : "false"} onClick={() => set("fee", "all")}>Any fee</button>
        {state.filters.feeBands.map((b) => (
          <button key={b.id} type="button" className={s.chip} data-on={value.fee === b.id ? "true" : "false"} onClick={() => set("fee", b.id)}>{b.label}</button>
        ))}
      </div>
      <div className={s.chips}>
        <button type="button" className={s.chip} data-on={value.minPackage === "all" ? "true" : "false"} onClick={() => set("minPackage", "all")}>Any package</button>
        {state.filters.packageSteps.map((n) => (
          <button key={n} type="button" className={s.chip} data-on={value.minPackage === String(n) ? "true" : "false"} onClick={() => set("minPackage", String(n))}>{n}+ LPA</button>
        ))}
      </div>
      <div className={s.chips}>
        <button type="button" className={s.chip} data-on={value.minRating === "all" ? "true" : "false"} onClick={() => set("minRating", "all")}>Any rating</button>
        {state.filters.ratingSteps.map((n) => (
          <button key={n} type="button" className={s.chip} data-on={value.minRating === String(n) ? "true" : "false"} onClick={() => set("minRating", String(n))}>{n}+ ★</button>
        ))}
        <button type="button" className={s.chip} data-on={value.sponsored === "yes" ? "true" : "false"} onClick={() => set("sponsored", value.sponsored === "yes" ? "all" : "yes")}>Sponsored</button>
        <button type="button" className={s.chip} data-on={value.active === "active" ? "true" : "false"} onClick={() => set("active", value.active === "active" ? "all" : "active")}>Active only</button>
        <button type="button" className={s.chip} data-on={value.active === "inactive" ? "true" : "false"} onClick={() => set("active", value.active === "inactive" ? "all" : "inactive")}>Inactive</button>
      </div>
    </div>
  );
}
