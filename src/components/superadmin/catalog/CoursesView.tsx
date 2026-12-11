"use client";

import { useMemo, useState } from "react";
import { Badge, Button } from "@/components/ui";
import { useOwnerDrawer } from "../DrawerProvider";
import { useCatalog } from "./CatalogStore";
import { collegeCountForCourse, type CatalogCourse } from "./dummy-catalog";
import { CourseForm } from "./CourseForm";
import s from "../dashboard.module.css";

export function CoursesView() {
  const { state } = useCatalog();
  const { openDrawer } = useOwnerDrawer();
  const [q, setQ] = useState("");
  const [stream, setStream] = useState("all");
  const [status, setStatus] = useState<"all" | "active" | "inactive">("all");

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return state.courses.filter((r) => {
      if (stream !== "all" && r.streamKey !== stream) return false;
      if (status === "active" && !r.active) return false;
      if (status === "inactive" && r.active) return false;
      if (!needle) return true;
      return [r.key, r.fullName, r.slug, r.streamKey].some((v) => v.toLowerCase().includes(needle));
    });
  }, [state.courses, q, stream, status]);

  const openForm = (initial?: CatalogCourse) => {
    openDrawer({
      title: initial ? "Edit course" : "Add course",
      eyebrow: "Catalog",
      description: "Degree offered under a stream. Slug feeds SEO college listing URLs.",
      width: 480,
      content: <CourseForm initial={initial} />,
    });
  };

  return (
    <>
      <div className={s.lead}>
        <div>
          <h2>Courses</h2>
          <p>Degrees shown in Explore tabs and listing filters.</p>
        </div>
        <div className={s.actions}>
          <Button variant="primary" onClick={() => openForm()}>Add course</Button>
        </div>
      </div>

      <div className={s.card}>
        <div className={s.toolbar}>
          <input className={s.search} type="search" placeholder="Search courses…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search courses" />
          <select className={s.filter} value={stream} onChange={(e) => setStream(e.target.value)} aria-label="Stream">
            <option value="all">All streams</option>
            {state.streams.map((st) => <option key={st.id} value={st.key}>{st.label}</option>)}
          </select>
          <select className={s.filter} value={status} onChange={(e) => setStatus(e.target.value as typeof status)} aria-label="Status">
            <option value="all">All statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>

        <div className={s.tableWrap}>
          <table className={s.table}>
            <thead>
              <tr>
                <th>Course</th>
                <th>Slug</th>
                <th>Stream</th>
                <th>Duration</th>
                <th>Colleges</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr><td colSpan={7}><p className={s.empty}>No courses match.</p></td></tr>
              ) : rows.map((r) => (
                <tr key={r.id}>
                  <td>
                    <div className={s.nameCell}>
                      <strong>{r.key}</strong>
                      <span>{r.fullName}</span>
                    </div>
                  </td>
                  <td className="num">{r.slug}</td>
                  <td>{r.streamKey}</td>
                  <td>{r.duration}</td>
                  <td className="num">{collegeCountForCourse(state.colleges, r.key)}</td>
                  <td><Badge tone={r.active ? "green" : "red"} shape="pill">{r.active ? "Active" : "Inactive"}</Badge></td>
                  <td><div className={s.rowActions}><Button size="sm" variant="ghost" onClick={() => openForm(r)}>Edit</Button></div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
