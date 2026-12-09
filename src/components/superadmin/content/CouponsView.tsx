"use client";

import { useMemo, useState } from "react";
import { Badge, Button } from "@/components/ui";
import { useOwnerDrawer } from "../DrawerProvider";
import { useContent } from "./ContentStore";
import { CouponForm } from "./CouponForm";
import type { ContentCoupon } from "./dummy-content";
import s from "../dashboard.module.css";

export function CouponsView() {
  const { state } = useContent();
  const { openDrawer } = useOwnerDrawer();
  const [q, setQ] = useState("");

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return state.coupons.filter((c) => !needle || [c.name, c.slug, c.city, c.short].some((v) => v.toLowerCase().includes(needle)));
  }, [state.coupons, q]);

  const open = (initial?: ContentCoupon) => openDrawer({
    title: initial ? "Edit coupon ticket" : "Add coupon ticket",
    eyebrow: "Commerce",
    width: 520,
    content: <CouponForm initial={initial} />,
  });

  return (
    <div className={s.page}>
      <div className={s.lead}>
        <div>
          <h2>Coupons</h2>
          <p>Home “College forms with coupons” tickets (logo path string only).</p>
        </div>
        <div className={s.actions}><Button variant="primary" onClick={() => open()}>Add coupon</Button></div>
      </div>
      <div className={s.card}>
        <div className={s.toolbar}>
          <input className={s.search} type="search" placeholder="Search coupons…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search" />
        </div>
        <div className={s.tableWrap}>
          <table className={s.table}>
            <thead>
              <tr>
                <th>College</th>
                <th>City</th>
                <th>Courses</th>
                <th>Coupon covers</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((c) => (
                <tr key={c.id}>
                  <td>
                    <div className={s.nameCell}>
                      <strong>{c.name}</strong>
                      <span>{c.short} · {c.slug}</span>
                    </div>
                  </td>
                  <td>{c.city}</td>
                  <td>{c.courses.join(", ")}</td>
                  <td>{c.couponCourses.join(", ")}</td>
                  <td><Badge tone={c.active ? "green" : "red"} shape="pill">{c.active ? "Active" : "Inactive"}</Badge></td>
                  <td><div className={s.rowActions}><Button size="sm" variant="ghost" onClick={() => open(c)}>Edit</Button></div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
