import Link from "next/link";
import { adminGet, adminSession } from "@/lib/admin";
import { getStates } from "@/lib/directory";
import { readScholarship } from "@/lib/scholarships";
import { DataTable, Flash, LoadError, OpButton, rowsOf } from "../ui";
import { ScholarshipForm } from "./ScholarshipForm";
import s from "../admin.module.css";

export const metadata = { title: "Scholarships" };

type SP = { searchParams: Promise<Record<string, string | string[] | undefined>> };
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() || "";

/**
 * The public scholarship catalog: GET / POST /admin/scholarships, PUT / DELETE /admin/scholarships/{id}, and the
 * scraper's staging queue (GET /admin/scholarships/import/candidates, POST /admin/scholarships/import, which is
 * idempotent: rows already merged are skipped).
 */
export default async function ScholarshipsAdminPage({ searchParams }: SP) {
  const sp = await searchParams;
  const tab = one(sp.tab) === "import" ? "import" : "catalog";
  const q = one(sp.q).toLowerCase().slice(0, 80);
  const { token } = await adminSession();
  const back = "/admin/scholarships";
  const [catalog, candidates, states] = await Promise.all([
    adminGet<unknown>("autofill", "/admin/scholarships", token),
    adminGet<unknown>("autofill", "/admin/scholarships/import/candidates", token),
    getStates(),
  ]);
  const waiting = candidates.ok ? rowsOf(candidates.data) : [];

  const raw = catalog.ok ? rowsOf(catalog.data) : [];
  const items = raw.flatMap((r) => { const x = readScholarship(r); return x ? [x] : []; });
  const unreadable = raw.length - items.length;
  const shown = items
    .filter((x) => !q || `${x.name} ${x.provider ?? ""} ${x.stateName ?? ""}`.toLowerCase().includes(q))
    .map((x) => ({ id: x.id, name: x.name, provider: x.provider, level: x.level, state: x.stateName, amount: x.amount, deadline: x.deadline, link: x.url ? "OK" : "Missing or unsafe" }));

  return (
    <>
      <div className={s.title}><div><h1>Scholarships</h1><p>The catalog students see on /scholarships. Changes show there within a minute.</p></div></div>
      <Flash sp={sp} />
      <nav className={s.tabs} aria-label="Scholarship views">
        <Link href={back} aria-current={tab === "catalog" ? "page" : undefined}>Catalog{catalog.ok ? ` (${items.length})` : ""}</Link>
        <Link href={`${back}?tab=import`} aria-current={tab === "import" ? "page" : undefined}>Waiting to import{candidates.ok ? ` (${waiting.length})` : ""}</Link>
      </nav>

      {tab === "catalog" ? (
        <>
          <section className={s.card}>
            <form className={s.toolbar} action={back} method="get" role="search">
              <input name="q" placeholder="Filter by name, provider or state" defaultValue={q} aria-label="Filter scholarships" />
              <button type="submit">Filter</button>
              {q && <Link href={back}>Clear</Link>}
            </form>
            {!catalog.ok ? <LoadError message={catalog.message} /> : (
              <DataTable rows={shown} columns={["name", "provider", "level", "state", "amount", "deadline", "link"]}
                link={(r) => `${back}/${encodeURIComponent(String(r.id))}`} empty={q ? "No scholarship matches." : "The catalog is empty."} />
            )}
            {unreadable > 0 && <p className={s.note}>{unreadable} row{unreadable === 1 ? " has" : "s have"} no ID or name and can&apos;t be shown or edited here.</p>}
          </section>
          <section className={s.card}>
            <details open={catalog.ok && items.length === 0}>
              <summary style={{ cursor: "pointer", fontWeight: 700 }}>Add a scholarship</summary>
              <div style={{ marginTop: 12 }}><ScholarshipForm op="scholarship.create" back={back} states={states.map((x) => x.name)} submit="Add scholarship" /></div>
            </details>
          </section>
        </>
      ) : (
        <section className={s.card}>
          <div className={s.title}>
            <div><h2>Found by the scraper</h2><p className={s.note}>Check these rows, then promote them. Rows already in the catalog are skipped, so it&apos;s safe to run twice.</p></div>
            {waiting.length > 0 && <OpButton op="scholarship.import" back={back} tone="primary">Promote {waiting.length} to the catalog</OpButton>}
          </div>
          {!candidates.ok ? <LoadError message={candidates.message} /> : <DataTable rows={waiting} maxCols={7} empty="Nothing waiting. The scraper hasn't found new schemes." />}
        </section>
      )}
    </>
  );
}
