import { ownerSession, opsGet } from "@/lib/superadmin";
import { opsAction } from "../../actions";
import { replaceFeaturedToolsAction } from "../actions";
import { Flash, LoadError } from "../../ui";
import s from "../../ops.module.css";

export const metadata = { title: "Featured" };

type SP = { searchParams: Promise<Record<string, string | string[] | undefined>> };
type FeaturedConfig = { collegeSlugs: string[]; courseTabKeys: string[] };
type Tool = { id: string; title: string; description: string | null; href: string; icon: string | null; tone: string | null; sortOrder: number; active: boolean };

const SPARE_ROWS = 3;

export default async function FeaturedPage({ searchParams }: SP) {
  const sp = await searchParams;
  const { token } = await ownerSession();
  const back = "/owner-dashboard/ops/content/featured";
  const [configRes, toolsRes] = await Promise.all([
    opsGet<FeaturedConfig>("autofill", "/admin/content/featured", token),
    opsGet<Tool[]>("autofill", "/admin/content/featured/tools", token),
  ]);
  const config = configRes.ok ? configRes.data : null;
  const tools = toolsRes.ok && Array.isArray(toolsRes.data) ? toolsRes.data : [];
  const rows = [...tools, ...Array.from({ length: SPARE_ROWS }, () => ({ id: "", title: "", description: "", href: "", icon: "", tone: "", sortOrder: tools.length, active: false }))];

  return (
    <>
      <div className={s.title}><div><h1>Featured</h1><p>Which colleges and course tabs are pinned to the homepage, plus the tool cards shown there.</p></div></div>
      <Flash sp={sp} />
      {!config ? <LoadError message={configRes.ok ? "" : configRes.message} /> : (
        <section className={s.card}>
          <h2>Featured colleges & course tabs</h2>
          <form action={opsAction} className={s.form}>
            <input type="hidden" name="op" value="featured.update" />
            <input type="hidden" name="back" value={back} />
            <label style={{ flex: "1 1 100%" }}>College slugs (comma-separated)<input name="collegeSlugs" defaultValue={config.collegeSlugs.join(", ")} /></label>
            <label style={{ flex: "1 1 100%" }}>Course tab keys (comma-separated)<input name="courseTabKeys" defaultValue={config.courseTabKeys.join(", ")} /></label>
            <button type="submit" className={s.btn}>Save</button>
          </form>
        </section>
      )}
      <section className={s.card}>
        <h2>Tool cards</h2>
        <form action={replaceFeaturedToolsAction} className={s.form}>
          <input type="hidden" name="back" value={back} />
          <div className={s.rows}>
            {rows.map((r, i) => (
              <div key={i} className={s.rowItem}>
                <input name={`tool[${i}].title`} placeholder="Title" defaultValue={r.title} aria-label="Title" style={{ flex: 1 }} />
                <input name={`tool[${i}].description`} placeholder="Description" defaultValue={r.description ?? ""} aria-label="Description" style={{ flex: 2 }} />
                <input name={`tool[${i}].href`} placeholder="/path" defaultValue={r.href} aria-label="Link" style={{ flex: 1 }} />
                <input name={`tool[${i}].icon`} placeholder="icon" defaultValue={r.icon ?? ""} aria-label="Icon" style={{ width: 90 }} />
                <input name={`tool[${i}].sortOrder`} type="number" defaultValue={r.sortOrder} aria-label="Sort order" style={{ width: 80 }} />
                <label style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 13 }}>
                  <input type="checkbox" name={`tool[${i}].active`} defaultChecked={r.active} /> Active
                </label>
              </div>
            ))}
          </div>
          <button type="submit" className={s.btn}>Save tool cards</button>
        </form>
      </section>
    </>
  );
}
