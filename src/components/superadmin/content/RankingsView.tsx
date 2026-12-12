"use client";

import { useMemo, useState } from "react";
import { Badge, Button } from "@/components/ui";
import { useOwnerDrawer } from "../DrawerProvider";
import { useContent } from "./ContentStore";
import { RankForm } from "./RankForm";
import type { CollegeRankRow } from "./dummy-content";
import s from "../dashboard.module.css";

export function RankingsView() {
  const { state } = useContent();
  const { openDrawer } = useOwnerDrawer();
  const [q, setQ] = useState("");
  const [agency, setAgency] = useState("all");

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return state.ranks
      .filter((r) => {
        if (agency !== "all" && r.agencyKey !== agency) return false;
        if (!needle) return true;
        return [r.collegeName, r.collegeSlug, r.stream, r.agencyKey].some((v) => v.toLowerCase().includes(needle));
      })
      .sort((a, b) => a.rank - b.rank || a.collegeName.localeCompare(b.collegeName));
  }, [state.ranks, q, agency]);

  const agencyLabel = (key: string) => state.rankAgencies.find((a) => a.key === key)?.label ?? key;

  const open = (initial?: CollegeRankRow) => openDrawer({
    title: initial ? "Edit rank" : "Add rank",
    eyebrow: "Data",
    width: 480,
    content: <RankForm initial={initial} />,
  });

  return (
    <div className={s.page}>
      <div className={s.lead}>
        <div>
          <h2>Rankings</h2>
          <p>Agency ranks per college. NIRF seeded from catalog; other agencies are editable dummies.</p>
        </div>
        <div className={s.actions}><Button variant="primary" onClick={() => open()}>Add rank</Button></div>
      </div>
      <div className={s.card}>
        <div className={s.toolbar}>
          <input className={s.search} type="search" placeholder="Search colleges…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search" />
          <select className={s.filter} value={agency} onChange={(e) => setAgency(e.target.value)} aria-label="Agency">
            <option value="all">All agencies</option>
            {state.rankAgencies.map((a) => (
              <option key={a.id} value={a.key}>{a.label}</option>
            ))}
          </select>
        </div>
        <div className={s.tableWrap}>
          <table className={s.table}>
            <thead>
              <tr>
                <th>College</th>
                <th>Agency</th>
                <th>Stream</th>
                <th>Year</th>
                <th>Rank</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr><td colSpan={6}><p className={s.empty}>No ranks match.</p></td></tr>
              ) : rows.slice(0, 200).map((r) => (
                <tr key={r.id}>
                  <td>
                    <div className={s.nameCell}>
                      <strong>{r.collegeName}</strong>
                      <span>{r.collegeSlug}</span>
                    </div>
                  </td>
                  <td><Badge tone="blue" shape="pill">{agencyLabel(r.agencyKey)}</Badge></td>
                  <td>{r.stream}</td>
                  <td className="num">{r.year}</td>
                  <td className="num">#{r.rank}</td>
                  <td><div className={s.rowActions}><Button size="sm" variant="ghost" onClick={() => open(r)}>Edit</Button></div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {rows.length > 200 && <p className={s.empty}>Showing first 200 of {rows.length}. Refine filters to narrow.</p>}
      </div>
    </div>
  );
}
