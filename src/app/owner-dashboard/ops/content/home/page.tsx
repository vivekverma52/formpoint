import { ownerSession, opsGet } from "@/lib/superadmin";
import { opsAction } from "../../actions";
import { replaceHomeSectionsAction } from "../actions";
import { Flash, LoadError } from "../../ui";
import s from "../../ops.module.css";

export const metadata = { title: "Homepage content" };

type SP = { searchParams: Promise<Record<string, string | string[] | undefined>> };
type HomeConfig = { tickerText: string | null; tickerCtaLabel: string | null; heroLine1: string | null; heroLine2: string | null };
type Section = { id: string; key: string; title: string; visible: boolean; sortOrder: number };

const SPARE_ROWS = 4;

export default async function HomeContentPage({ searchParams }: SP) {
  const sp = await searchParams;
  const { token } = await ownerSession();
  const back = "/owner-dashboard/ops/content/home";
  const [configRes, sectionsRes] = await Promise.all([
    opsGet<HomeConfig>("autofill", "/admin/content/home", token),
    opsGet<Section[]>("autofill", "/admin/content/home/sections", token),
  ]);
  const config = configRes.ok ? configRes.data : null;
  const sections = sectionsRes.ok && Array.isArray(sectionsRes.data) ? sectionsRes.data : [];
  const rows = [...sections, ...Array.from({ length: SPARE_ROWS }, () => ({ id: "", key: "", title: "", visible: false, sortOrder: sections.length }))];

  return (
    <>
      <div className={s.title}><div><h1>Homepage content</h1><p>Ticker text, hero copy, and which sections of the homepage are visible.</p></div></div>
      <Flash sp={sp} />
      {!config ? <LoadError message={configRes.ok ? "" : configRes.message} /> : (
        <section className={s.card}>
          <h2>Ticker & hero</h2>
          <form action={opsAction} className={s.form}>
            <input type="hidden" name="op" value="home.update" />
            <input type="hidden" name="back" value={back} />
            <label>Ticker text<input name="tickerText" defaultValue={config.tickerText ?? ""} /></label>
            <label>Ticker CTA label<input name="tickerCtaLabel" defaultValue={config.tickerCtaLabel ?? ""} /></label>
            <label>Hero line 1<input name="heroLine1" defaultValue={config.heroLine1 ?? ""} /></label>
            <label>Hero line 2<input name="heroLine2" defaultValue={config.heroLine2 ?? ""} /></label>
            <button type="submit" className={s.btn}>Save</button>
          </form>
        </section>
      )}
      <section className={s.card}>
        <h2>Sections</h2>
        <p style={{ margin: 0, fontSize: 13, color: "var(--mute)" }}>Key is a fixed homepage block id (e.g. ticker, news, deadlines, streams, tools, coupons, featuredColleges, courseTabs, exams, scholarships). Saving replaces the whole list — leave a row's key blank to drop it.</p>
        <form action={replaceHomeSectionsAction} className={s.form}>
          <input type="hidden" name="back" value={back} />
          <div className={s.rows}>
            {rows.map((r, i) => (
              <div key={i} className={s.rowItem}>
                <input name={`section[${i}].key`} placeholder="key" defaultValue={r.key} aria-label="Key" style={{ width: 140 }} />
                <input name={`section[${i}].title`} placeholder="Title" defaultValue={r.title} aria-label="Title" style={{ flex: 1 }} />
                <input name={`section[${i}].sortOrder`} type="number" placeholder="Order" defaultValue={r.sortOrder} aria-label="Sort order" style={{ width: 80 }} />
                <label style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 13 }}>
                  <input type="checkbox" name={`section[${i}].visible`} defaultChecked={r.visible} /> Visible
                </label>
              </div>
            ))}
          </div>
          <button type="submit" className={s.btn}>Save sections</button>
        </form>
      </section>
    </>
  );
}
