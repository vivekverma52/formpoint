import Link from "next/link";
import { ownerSession, opsGet } from "@/lib/superadmin";
import { opsAction } from "../../../actions";
import { Flash, LoadError } from "../../../ui";
import s from "../../../ops.module.css";

export const metadata = { title: "Edit article" };

type Props = { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };
type NewsArticle = { id: string; slug: string; category: string | null; title: string; body: string | null; live: boolean; published: boolean };

export default async function EditNewsPage({ params, searchParams }: Props) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const { token } = await ownerSession();
  const back = `/owner-dashboard/ops/content/news/${encodeURIComponent(id)}`;
  const res = await opsGet<NewsArticle[]>("autofill", "/admin/content/news", token);
  const article = res.ok ? res.data.find((a) => a.id === id) : null;

  return (
    <>
      <div className={s.title}><div><h1>{article?.title ?? "Article"}</h1><p><Link href="/owner-dashboard/ops/content/news" style={{ color: "var(--blue)" }}>← All news</Link></p></div></div>
      <Flash sp={sp} />
      {!res.ok ? <LoadError message={res.message} /> : !article ? <LoadError message="Article not found." /> : (
        <section className={s.card}>
          <form action={opsAction} className={s.form}>
            <input type="hidden" name="op" value="news.update" />
            <input type="hidden" name="back" value={back} />
            <input type="hidden" name="id" value={article.id} />
            <label>Slug<input name="slug" required defaultValue={article.slug} /></label>
            <label>Category<input name="category" defaultValue={article.category ?? ""} /></label>
            <label style={{ flex: "1 1 100%" }}>Title<input name="title" required defaultValue={article.title} /></label>
            <label style={{ flex: "1 1 100%" }}>Body<textarea name="body" rows={8} defaultValue={article.body ?? ""} /></label>
            <label style={{ display: "flex", alignItems: "center", gap: 6, flex: "0 0 auto" }}><input type="checkbox" name="live" defaultChecked={article.live} /> Live now</label>
            <button type="submit" className={s.btn}>Save</button>
          </form>
        </section>
      )}
    </>
  );
}
