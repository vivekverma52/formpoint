"use client";

import { useMemo, useState } from "react";
import { Badge, Button } from "@/components/ui";
import { useOwnerDrawer } from "../DrawerProvider";
import { useContent } from "./ContentStore";
import { DeadlineForm, ExamForm } from "./ExamForm";
import type { ContentDeadline, ContentExam } from "./dummy-content";
import s from "../dashboard.module.css";

export function ExamsView() {
  const { state } = useContent();
  const { openDrawer } = useOwnerDrawer();
  const [tab, setTab] = useState<"exams" | "deadlines">("exams");
  const [q, setQ] = useState("");

  const exams = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return state.exams.filter((e) => !needle || [e.key, e.fullName, e.conductedBy].some((v) => v.toLowerCase().includes(needle)));
  }, [state.exams, q]);

  const deadlines = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return state.deadlines.filter((d) => !needle || [d.title, d.by, d.exam].some((v) => v.toLowerCase().includes(needle)));
  }, [state.deadlines, q]);

  const openExam = (initial?: ContentExam) => openDrawer({
    title: initial ? "Edit exam" : "Add exam",
    eyebrow: "Content",
    width: 480,
    content: <ExamForm initial={initial} />,
  });

  const openDeadline = (initial?: ContentDeadline) => openDrawer({
    title: initial ? "Edit deadline" : "Add deadline",
    eyebrow: "Content",
    width: 480,
    content: <DeadlineForm initial={initial} />,
  });

  return (
    <div className={s.page}>
      <div className={s.lead}>
        <div>
          <h2>Exams & deadlines</h2>
          <p>Top entrance exams and Opportunity Hub deadlines.</p>
        </div>
        <div className={s.actions}>
          <Button variant="primary" onClick={() => (tab === "exams" ? openExam() : openDeadline())}>
            {tab === "exams" ? "Add exam" : "Add deadline"}
          </Button>
        </div>
      </div>

      <nav className={s.subNav} aria-label="Exams tabs">
        <button type="button" className={s.subNavLink} aria-current={tab === "exams" ? "page" : undefined} onClick={() => setTab("exams")}>Exams</button>
        <button type="button" className={s.subNavLink} aria-current={tab === "deadlines" ? "page" : undefined} onClick={() => setTab("deadlines")}>Deadlines</button>
      </nav>

      <div className={s.card}>
        <div className={s.toolbar}>
          <input className={s.search} type="search" placeholder="Search…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search" />
        </div>
        {tab === "exams" ? (
          <div className={s.tableWrap}>
            <table className={s.table}>
              <thead>
                <tr>
                  <th>Exam</th>
                  <th>By</th>
                  <th>Date</th>
                  <th>Unit</th>
                  <th>Accepted</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {exams.map((e) => (
                  <tr key={e.id}>
                    <td>
                      <div className={s.nameCell}>
                        <strong>{e.key}</strong>
                        <span>{e.fullName}</span>
                      </div>
                    </td>
                    <td>{e.conductedBy}</td>
                    <td className="num">{e.date}</td>
                    <td>{e.unit}</td>
                    <td className="num">{e.acceptedBy}</td>
                    <td><Badge tone={e.active ? "green" : "red"} shape="pill">{e.active ? "Active" : "Inactive"}</Badge></td>
                    <td><div className={s.rowActions}><Button size="sm" variant="ghost" onClick={() => openExam(e)}>Edit</Button></div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className={s.tableWrap}>
            <table className={s.table}>
              <thead>
                <tr>
                  <th>Title</th>
                  <th>By</th>
                  <th>Exam</th>
                  <th>Date</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {deadlines.map((d) => (
                  <tr key={d.id}>
                    <td><strong>{d.title}</strong></td>
                    <td>{d.by}</td>
                    <td>{d.exam}</td>
                    <td className="num">{d.date}</td>
                    <td><Badge tone={d.active ? "green" : "red"} shape="pill">{d.active ? "Active" : "Inactive"}</Badge></td>
                    <td><div className={s.rowActions}><Button size="sm" variant="ghost" onClick={() => openDeadline(d)}>Edit</Button></div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
