import { CheckedForm } from "../CheckedForm";
import { SCHOLARSHIP_LEVELS } from "../fields";
import s from "../admin.module.css";

const LEVEL_LABEL: Record<string, string> = { CENTRAL: "Central", STATE: "State", PRIVATE: "Private / trust" };

/** Add or edit form for one scholarship → adminAction. Checked in the browser first, so a mistake keeps what was typed. */
export function ScholarshipForm({ op, back, values = {}, id, states, submit }: {
  op: "scholarship.create" | "scholarship.update"; back: string; values?: Record<string, string>; id?: string; states: string[]; submit: string;
}) {
  const v = (k: string) => values[k] ?? "";
  return (
    <CheckedForm check="scholarship">
      <input type="hidden" name="op" value={op} />
      <input type="hidden" name="back" value={back} />
      {id && <input type="hidden" name="id" value={id} />}
      <label data-wide>Name<input name="name" required maxLength={200} defaultValue={v("name")} placeholder="e.g. Central Sector Scheme of Scholarship" /></label>
      <label>Provider<input name="provider" maxLength={200} defaultValue={v("provider")} placeholder="e.g. Ministry of Education" /></label>
      <label>Level
        <select name="level" required defaultValue={v("level").toUpperCase()}>
          <option value="" disabled>Choose</option>
          {SCHOLARSHIP_LEVELS.map((l) => <option key={l} value={l}>{LEVEL_LABEL[l] ?? l}</option>)}
        </select>
      </label>
      <label>State (state schemes only)<input name="stateName" list="scholarship-states" maxLength={80} defaultValue={v("stateName")} /></label>
      <label>Amount, as text<input name="amountText" maxLength={120} defaultValue={v("amountText")} placeholder="e.g. ₹50,000 a year" /></label>
      <label>Or maximum amount (₹)<input name="maxAmount" inputMode="numeric" pattern="\d{1,9}" defaultValue={v("maxAmount")} placeholder="e.g. 20000" /></label>
      <label>Last date to apply<input name="deadline" type="date" defaultValue={v("deadline")} /></label>
      <label data-wide>Official link<input name="url" type="url" maxLength={500} defaultValue={v("url")} placeholder="https://scholarships.gov.in/…" /></label>
      <label data-wide>Who can apply<textarea name="eligibility" maxLength={2000} defaultValue={v("eligibility")} placeholder="e.g. Above the 80th percentile in Class 12, family income up to ₹4.5 lakh." /></label>
      <datalist id="scholarship-states">{states.map((n) => <option key={n} value={n} />)}</datalist>
      <button type="submit" className={s.btn}>{submit}</button>
    </CheckedForm>
  );
}
