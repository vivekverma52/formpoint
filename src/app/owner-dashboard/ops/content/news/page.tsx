import { ownerSession, opsGet } from "@/lib/superadmin";
import { opsAction } from "../../actions";
import { DataTable, Flash, LoadError, OpButton } from "../../ui";
import s from "../../ops.module.css";

export const metadata = { title: "News" };

type SP = { searchParams: Promise<Record<string, string | string[] | undefined>> };

/** Full CRUD against content.news_article — stable slug, individually publishable. */
export default async function NewsPage({ searchParams }: SP) {
  const sp = await searchParams;
  const { token } = await ownerSession();
  const back = "/owner-dashboard/ops/content/news";
  const res = await opsGet<Record<string, unknown>[]>("autofill", "/admin/content/news", token);
  return (
    <>
      <div className={s.title}><div><h1>News</h1><p>Draft, edit, and publish articles. Unpublished drafts never show on the public site.</p></div></div>
      <Flash sp={sp} />
      {!res.ok ? <LoadError message={res.message} /> : (
        <DataTable rows={Array.isArray(res.data) ? res.data : []} maxCols={6} empty="No articles yet." link={(r) => (r.id ? `/owner-dashboard/ops/content/news/${encodeURIComponent(String(r.id))}` : null)} actions={(r) => {
          const id = String(r.id ?? "");
          if (!id) return null;
          return (
            <>
              {r.published ? (
                <OpButton op="news.unpublish" back={back} fields={{ id }}>Unpublish</OpButton>
              ) : (
                <OpButton op="news.publish" back={back} fields={{ id }} tone="primary">Publish</OpButton>
              )}
              <OpButton op="news.delete" back={back} fields={{ id }} tone="danger">Delete</OpButton>
            </>
          );
        }} />
      )}
      <section className={s.card}>
        <h2>New article</h2>
        <form action={opsAction} className={s.form}>
          <input type="hidden" name="op" value="news.create" />
          <input type="hidden" name="back" value={back} />
          <label>Slug<input name="slug" required placeholder="e.g. josaa-2027-rounds" /></label>
          <label>Category<input name="category" placeholder="e.g. Admissions" /></label>
          <label style={{ flex: "1 1 100%" }}>Title<input name="title" required /></label>
          <label style={{ flex: "1 1 100%" }}>Body<textarea name="body" rows={4} /></label>
          <label style={{ display: "flex", alignItems: "center", gap: 6, flex: "0 0 auto" }}><input type="checkbox" name="live" /> Live now</label>
          <button type="submit" className={s.btn}>Create draft</button>
        </form>
      </section>
    </>
  );
}
