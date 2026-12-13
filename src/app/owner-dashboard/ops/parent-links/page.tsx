import { opsAction } from "../actions";
import { Flash } from "../ui";
import s from "../ops.module.css";

export const metadata = { title: "Parent links" };

type SP = { searchParams: Promise<Record<string, string | string[] | undefined>> };

/**
 * POST /admin/parent-links {parentUserId, studentUserId, relation} and POST /admin/parent-links/{id}/verify.
 * There's no list endpoint, so this page is two forms. Find user IDs on the Accounts page.
 */
export default async function ParentLinksPage({ searchParams }: SP) {
  const sp = await searchParams;
  const back = "/owner-dashboard/ops/parent-links";
  return (
    <>
      <div className={s.title}><div><h1>Parent links</h1><p>Connect a parent&apos;s account to a student&apos;s. Look up user IDs on the Accounts page.</p></div></div>
      <Flash sp={sp} />
      <section className={s.card}>
        <h2>Create a link</h2>
        <form action={opsAction} className={s.form}>
          <input type="hidden" name="op" value="parentLink.create" />
          <input type="hidden" name="back" value={back} />
          <label>Parent user ID<input name="parentUserId" required /></label>
          <label>Student user ID<input name="studentUserId" required /></label>
          <label>Relation
            <select name="relation" required defaultValue="">
              <option value="" disabled>Choose</option>
              <option value="FATHER">Father</option><option value="MOTHER">Mother</option><option value="GUARDIAN">Guardian</option>
            </select>
          </label>
          <button type="submit" className={s.btn}>Create link</button>
        </form>
        <p style={{ margin: 0, fontSize: 13, color: "var(--mute)" }}>Relation values are our assumption; the API doc doesn&apos;t list them.</p>
      </section>
      <section className={s.card}>
        <h2>Verify a link</h2>
        <form action={opsAction} className={s.form}>
          <input type="hidden" name="op" value="parentLink.verify" />
          <input type="hidden" name="back" value={back} />
          <label>Parent link ID<input name="id" required /></label>
          <button type="submit" className={s.btn}>Verify</button>
        </form>
      </section>
    </>
  );
}
