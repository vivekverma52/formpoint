import { ownerSession, opsGet } from "@/lib/superadmin";
import { opsAction } from "../../ops/actions";
import { DataTable, Flash, LoadError, OpButton } from "../../ops/ui";
import s from "../../ops/ops.module.css";

export const metadata = { title: "Boards" };
type SP = { searchParams: Promise<Record<string, string | string[] | undefined>> };
type Board = Record<string, unknown> & { id?: string; code?: string; name?: string; level?: string; stateCode?: string | null };

export default async function BoardsPage({ searchParams }: SP) {
  const sp = await searchParams;
  const { token } = await ownerSession();
  const back = "/owner-dashboard/catalog/boards";
  const res = await opsGet<Board[]>("autofill", "/admin/ref/boards?limit=200", token);
  const boards = res.ok && Array.isArray(res.data) ? res.data : [];
  return (
    <>
      <div className={s.title}><div><h1>Boards</h1><p>Secondary and senior-secondary boards used by student education history.</p></div></div>
      <Flash sp={sp} />
      {!res.ok ? <LoadError message={res.message} /> : (
        <DataTable rows={boards} empty="No boards." actions={(r) => {
          const id = String(r.id ?? "");
          return id ? <OpButton op="ref.board.delete" back={back} fields={{ id }} tone="danger">Delete</OpButton> : null;
        }} />
      )}
      <section className={s.card}>
        <h2>Add a board</h2>
        <form action={opsAction} className={s.form}>
          <input type="hidden" name="op" value="ref.board.create" />
          <input type="hidden" name="back" value={back} />
          <label>Code<input name="code" required /></label>
          <label>Name<input name="name" required /></label>
          <label>Level
            <select name="level" required defaultValue="BOTH">
              <option value="SECONDARY">Secondary</option>
              <option value="SENIOR_SECONDARY">Senior secondary</option>
              <option value="BOTH">Both</option>
            </select>
          </label>
          <label>State code<input name="stateCode" maxLength={2} /></label>
          <button type="submit" className={s.btn}>Create board</button>
        </form>
      </section>
      {boards.map((b) => (
        <section key={String(b.id)} className={s.card}>
          <h2>Edit {String(b.name ?? b.code)}</h2>
          <form action={opsAction} className={s.form}>
            <input type="hidden" name="op" value="ref.board.update" />
            <input type="hidden" name="back" value={back} />
            <input type="hidden" name="id" value={String(b.id ?? "")} />
            <label>Code<input name="code" required defaultValue={String(b.code ?? "")} /></label>
            <label>Name<input name="name" required defaultValue={String(b.name ?? "")} /></label>
            <label>Level
              <select name="level" required defaultValue={String(b.level ?? "BOTH")}>
                <option value="SECONDARY">Secondary</option>
                <option value="SENIOR_SECONDARY">Senior secondary</option>
                <option value="BOTH">Both</option>
              </select>
            </label>
            <label>State code<input name="stateCode" maxLength={2} defaultValue={String(b.stateCode ?? "")} /></label>
            <button type="submit" className={s.btn}>Save {String(b.name ?? b.code)}</button>
          </form>
        </section>
      ))}
    </>
  );
}
