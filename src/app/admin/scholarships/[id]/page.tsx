import Link from "next/link";
import { notFound } from "next/navigation";
import { adminGet, adminSession } from "@/lib/admin";
import { getStates } from "@/lib/directory";
import { adminAction } from "../../actions";
import { scholarshipFormValues } from "../../fields";
import { Flash, LoadError, rowsOf } from "../../ui";
import { ScholarshipForm } from "../ScholarshipForm";
import s from "../../admin.module.css";

export const metadata = { title: "Edit scholarship" };

type Props = { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };
const ID = /^[A-Za-z0-9_-]{1,64}$/;

/**
 * Edit (PUT /admin/scholarships/{id}, a full replace) or delete one scholarship. The API has no single-row GET,
 * so the row comes from the list; the save sends it back whole with the form's changes on top.
 */
export default async function EditScholarshipPage({ params, searchParams }: Props) {
  const { id } = await params;
  if (!ID.test(id)) notFound();
  const sp = await searchParams;
  const { token } = await adminSession();
  const [res, states] = await Promise.all([adminGet<unknown>("autofill", "/admin/scholarships", token), getStates()]);
  const row = res.ok ? rowsOf(res.data).find((r) => String(r.id ?? r.scholarshipId) === id) : undefined;
  const back = `/admin/scholarships/${id}`;
  const values = row ? scholarshipFormValues(row) : {};

  return (
    <>
      <div className={s.title}>
        <div><h1>{values.name || "Scholarship"}</h1><p>ID <code>{id}</code></p></div>
        <Link href="/admin/scholarships" className={s.rowLink}>← All scholarships</Link>
      </div>
      <Flash sp={sp} />
      {!res.ok ? <LoadError message={res.message} /> : !row ? (
        <p className={s.empty}>No scholarship with this ID. It may have been deleted.</p>
      ) : (
        <>
          <section className={s.card}>
            <h2>Details</h2>
            <ScholarshipForm op="scholarship.update" back={back} id={id} values={values} states={states.map((x) => x.name)} submit="Save changes" />
          </section>
          <section className={`${s.card} ${s.danger}`}>
            <h2>Delete</h2>
            <p className={s.note}>Removes it from the public catalog straight away. This can&apos;t be undone.</p>
            <form action={adminAction} className={s.form}>
              <input type="hidden" name="op" value="scholarship.delete" />
              <input type="hidden" name="back" value={back} />
              <input type="hidden" name="id" value={id} />
              <label className={s.check}><input type="checkbox" name="confirm" value="yes" required /> I want to delete this scholarship</label>
              <button type="submit" className={s.btn}>Delete scholarship</button>
            </form>
          </section>
        </>
      )}
    </>
  );
}
