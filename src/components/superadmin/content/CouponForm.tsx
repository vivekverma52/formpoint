"use client";

import { useState, type FormEvent } from "react";
import { Button, Input, Select, useToast } from "@/components/ui";
import { useOwnerDrawer } from "../DrawerProvider";
import { useContent } from "./ContentStore";
import type { ContentCoupon } from "./dummy-content";
import s from "../dashboard.module.css";

export function CouponForm({ initial }: { initial?: ContentCoupon }) {
  const { upsertCoupon, state } = useContent();
  const { closeDrawer } = useOwnerDrawer();
  const { show } = useToast();
  const [loading, setLoading] = useState(false);

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const slug = String(fd.get("slug") || "").trim();
    const name = String(fd.get("name") || "").trim();
    if (!slug || !name) { show("Slug and name are required.", "red"); return; }
    if (state.coupons.some((c) => c.slug === slug && c.id !== initial?.id)) {
      show("A coupon ticket with this slug already exists.", "red");
      return;
    }
    const courses = String(fd.get("courses") || "").split(/[,\n]+/).map((x) => x.trim()).filter(Boolean);
    const couponCourses = String(fd.get("couponCourses") || "").split(/[,\n]+/).map((x) => x.trim()).filter(Boolean);
    setLoading(true);
    upsertCoupon({
      id: initial?.id,
      slug,
      name,
      short: String(fd.get("short") || "").trim() || slug.slice(0, 6).toUpperCase(),
      city: String(fd.get("city") || "").trim(),
      logo: String(fd.get("logo") || "").trim() || `/logos/${slug}.png`,
      courses,
      couponCourses,
      active: String(fd.get("active")) === "true",
    });
    show(initial ? "Coupon updated." : "Coupon created.", "green");
    setLoading(false);
    closeDrawer();
  };

  return (
    <form className={s.drawerForm} onSubmit={onSubmit}>
      <div className={s.formGrid}>
        <Input className={s.full} label="Name" name="name" defaultValue={initial?.name} required />
        <Input label="Slug" name="slug" defaultValue={initial?.slug} required />
        <Input label="Short" name="short" defaultValue={initial?.short} />
        <Input label="City" name="city" defaultValue={initial?.city} />
        <Input className={s.full} label="Logo path" name="logo" defaultValue={initial?.logo} hint="/logos/….png" />
        <Input className={s.full} label="Courses" name="courses" defaultValue={initial?.courses.join(", ")} hint="Comma-separated" />
        <Input className={s.full} label="Coupon covers" name="couponCourses" defaultValue={initial?.couponCourses.join(", ")} hint="Subset of courses" />
        <Select label="Status" name="active" defaultValue={initial?.active === false ? "false" : "true"} options={[{ value: "true", label: "Active" }, { value: "false", label: "Inactive" }]} />
      </div>
      <div className={s.formActions}>
        <Button type="button" variant="ghost" onClick={closeDrawer}>Cancel</Button>
        <Button type="submit" variant="primary" loading={loading}>{initial ? "Save" : "Create"}</Button>
      </div>
    </form>
  );
}
