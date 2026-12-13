"use client";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState, type FormEvent } from "react";
import { useFormStatus } from "react-dom";
import { Button, Input, Select, useFormToast, useToast } from "@/components/ui";
import { PROFILE_UPDATED } from "@/components/layout/AccountButton";
import type { Address, AddressType, AutofillProfile, Education, EducationLevel, RefOption } from "@/lib/backend/types";
import { DOC_TYPES, toRefOptions } from "@/lib/backend/types";
import { BLOOD_GROUP, DOC_LABEL, GENDER, MARITAL_STATUS, MARKS_TYPE, RELIGION, RESULT_STATUS, SESSIONS, withCurrent } from "@/lib/profile-options";
import type { FormState } from "../actions";
import { saveAddressAction, saveCoreAction, saveEducationAction, saveScoreAction } from "./actions";
import s from "./profile.module.css";

const initial: FormState = {};
type Opt = { value: string; label: string };
const pick = (label: string, opts: Opt[]): Opt[] => [{ value: "", label }, ...opts];
const ref = (list: RefOption[]): Opt[] => list.map((r) => ({ value: r.code, label: r.name }));
/** The saved option's id: the stored id if we have it, else the option whose name matches the name the backend returned. */
const idFor = (list: RefOption[], id: string | null | undefined, name: string | null | undefined) =>
  id || (name ? list.find((r) => r.name.trim().toLowerCase() === name.trim().toLowerCase())?.code : undefined) || null;

function Save({ children = "Save" }: { children?: string }) {
  const { pending } = useFormStatus();
  return <Button type="submit" variant="primary" loading={pending}>{children}</Button>;
}

function Status({ state, success = "Saved." }: { state: FormState; success?: string }) {
  useFormToast(state, success);
  // Tell the header ring to re-read the completion percentage.
  useEffect(() => { if (state.done) window.dispatchEvent(new Event(PROFILE_UPDATED)); }, [state]);
  if (state.error) return <p className={s.alert} role="alert">{state.error}</p>;
  if (state.done) return <p className={s.success} role="status">{success}</p>;
  return null;
}

// ---------- Personal (PUT /autofill-profile/core: full overwrite, so every field is always submitted) ----------
export function PersonalForm({ p, states, categories }: { p: AutofillProfile | null; states: RefOption[]; categories: RefOption[] }) {
  const [state, action] = useActionState(saveCoreAction, initial);
  const [pwd, setPwd] = useState(Boolean(p?.isPwd));
  const f = state.fieldErrors ?? {};
  return (
    <form action={action} className={s.form} noValidate>
      <Status state={state} success="Your personal details are saved." />
      <p className={s.legend}>Basic details</p>
      <Input name="fullName" label="Full name" hint="Exactly as on your Class 10 marksheet." autoComplete="name" defaultValue={p?.fullName ?? ""} error={f.fullName} />
      <div className={s.grid2}>
        <Input name="fatherName" label="Father's name" defaultValue={p?.fatherName ?? ""} />
        <Input name="motherName" label="Mother's name" defaultValue={p?.motherName ?? ""} />
      </div>
      <div className={s.grid3}>
        <Input name="dateOfBirth" type="date" label="Date of birth" autoComplete="bday" defaultValue={p?.dateOfBirth ?? ""} error={f.dateOfBirth} />
        <Select name="gender" label="Gender" options={pick("Select", withCurrent(GENDER, p?.gender))} defaultValue={p?.gender ?? ""} />
        <Select name="bloodGroup" label="Blood group" options={pick("Select", withCurrent(BLOOD_GROUP, p?.bloodGroup))} defaultValue={p?.bloodGroup ?? ""} />
      </div>

      <p className={s.legend}>Category and reservation</p>
      <div className={s.grid2}>
        {categories.length
          ? <Select name="categoryCode" label="Category" options={pick("Select", withCurrent(ref(categories), p?.categoryCode))} defaultValue={p?.categoryCode ?? ""} />
          : <Input name="categoryCode" label="Category" placeholder="e.g. GEN, OBC-NCL, SC, ST, EWS" defaultValue={p?.categoryCode ?? ""} />}
        <Input name="subCategory" label="Sub-category (if any)" defaultValue={p?.subCategory ?? ""} />
      </div>
      <label className={s.check}><input type="checkbox" name="isPwd" checked={pwd} onChange={(e) => setPwd(e.target.checked)} /> I am a person with a disability (PwD)</label>
      {pwd && (
        <div className={s.grid2}>
          <Input name="pwdType" label="Type of disability" defaultValue={p?.pwdType ?? ""} />
          <Input name="pwdPercent" type="number" inputMode="decimal" min={0} max={100} label="Disability percentage" defaultValue={p?.pwdPercent ?? ""} error={f.pwdPercent} />
        </div>
      )}
      <div className={s.grid3}>
        {states.length
          ? <Select name="domicileStateCode" label="Domicile state" options={pick("Select", withCurrent(ref(states), p?.domicileStateCode))} defaultValue={p?.domicileStateCode ?? ""} />
          : <Input name="domicileStateCode" label="Domicile state code" defaultValue={p?.domicileStateCode ?? ""} />}
        <Select name="religion" label="Religion" options={pick("Select", withCurrent(RELIGION, p?.religion))} defaultValue={p?.religion ?? ""} />
        <Input name="minorityStatus" label="Minority status (if any)" defaultValue={p?.minorityStatus ?? ""} />
      </div>

      <p className={s.legend}>Other details</p>
      <div className={s.grid3}>
        <Input name="panNumber" label="PAN (optional)" autoCapitalize="characters" maxLength={10} defaultValue={p?.panNumber ?? ""} error={f.panNumber} />
        <Input name="dlNumber" label="Driving licence (optional)" autoCapitalize="characters" defaultValue={p?.dlNumber ?? ""} />
        <Select name="maritalStatus" label="Marital status" options={pick("Select", withCurrent(MARITAL_STATUS, p?.maritalStatus))} defaultValue={p?.maritalStatus ?? ""} />
      </div>
      <div className={s.grid2}>
        <Input name="parentAltPhone" type="tel" inputMode="tel" label="Parent's mobile number" placeholder="98765 43210" defaultValue={p?.parentAltPhone ?? ""} error={f.parentAltPhone} />
        <Input name="annualFamilyIncomeInr" type="number" inputMode="numeric" min={0} label="Annual family income (₹)" defaultValue={p?.annualFamilyIncomeInr ?? ""} error={f.annualFamilyIncomeInr} />
      </div>
      <p className={s.muted}>We never ask for your Aadhaar number. Your email and mobile come from your account settings.</p>
      <div className={s.actions}><Save>Save personal details</Save></div>
    </form>
  );
}

// ---------- Address (PUT /autofill-profile/addresses/{type}) ----------
/** District dropdown, loaded from /ref/districts for the chosen state (public, via the /api proxy). */
function DistrictSelect({ stateCode, currentId, currentName }: { stateCode: string; currentId: string | null; currentName: string | null }) {
  const [list, setList] = useState<RefOption[] | null>(null);
  useEffect(() => {
    if (!stateCode) { setList([]); return; }
    let live = true;
    setList(null);
    fetch(`/api/ref/districts?stateCode=${encodeURIComponent(stateCode)}`)
      .then((r) => (r.ok ? r.json() : []))
      .then((rows: unknown) => { if (live) setList(toRefOptions(rows)); })
      .catch(() => { if (live) setList([]); });
    return () => { live = false; };
  }, [stateCode]);
  const current = idFor(list ?? [], currentId, currentName);
  const opts = withCurrent(ref(list ?? []), current);
  return (
    <Select name="districtId" label="District" disabled={!stateCode || list === null}
      options={pick(!stateCode ? "Choose a state first" : list === null ? "Loading…" : "Select", opts)} defaultValue={current ?? ""} key={`${stateCode}-${list?.length ?? "x"}`} />
  );
}

export function AddressForm({ type, a, states, copyFrom }: { type: AddressType; a: Address | null; states: RefOption[]; copyFrom?: Address | null }) {
  const [state, action] = useActionState(saveAddressAction, initial);
  const [vals, setVals] = useState<Address | null>(a);
  const [stateCode, setStateCode] = useState(a?.stateCode ?? "");
  const [formKey, setFormKey] = useState(0);
  const f = state.fieldErrors ?? {};
  const copy = () => { if (copyFrom) { setVals(copyFrom); setStateCode(copyFrom.stateCode); setFormKey((k) => k + 1); } };
  return (
    <form action={action} className={s.form} noValidate key={formKey}>
      <input type="hidden" name="type" value={type} />
      <Status state={state} success="Address saved." />
      {copyFrom && <div><Button type="button" variant="ghost" size="sm" onClick={copy}>Same as permanent address</Button></div>}
      <Input name="line1" label="House no., building, street" autoComplete="address-line1" defaultValue={vals?.line1 ?? ""} error={f.line1} />
      <Input name="line2" label="Area, locality (optional)" autoComplete="address-line2" defaultValue={vals?.line2 ?? ""} />
      <div className={s.grid2}>
        <Input name="village" label="Village (optional)" defaultValue={vals?.village ?? ""} />
        <Input name="taluka" label="Taluka / tehsil (optional)" defaultValue={vals?.taluka ?? ""} />
      </div>
      <div className={s.grid2}>
        <Input name="city" label="City / town" autoComplete="address-level2" defaultValue={vals?.city ?? ""} error={f.city} />
        <Input name="pincode" label="PIN code" inputMode="numeric" maxLength={6} autoComplete="postal-code" defaultValue={vals?.pincode ?? ""} error={f.pincode} />
      </div>
      <div className={s.grid2}>
        {states.length
          ? <Select name="stateCode" label="State" options={pick("Select", withCurrent(ref(states), stateCode))} value={stateCode} onChange={(e) => setStateCode(e.target.value)} error={f.stateCode} />
          : <Input name="stateCode" label="State code" defaultValue={stateCode} onChange={(e) => setStateCode(e.target.value)} error={f.stateCode} />}
        <DistrictSelect stateCode={stateCode} currentId={vals?.districtId ?? null}
          currentName={vals && vals.stateCode === stateCode ? vals.district ?? null : null} />
      </div>
      <div className={s.actions}><Save>Save address</Save></div>
    </form>
  );
}

// ---------- Education (PUT /autofill-profile/education/{level}) ----------
export function EducationForm({ level, board, e, boards }: { level: EducationLevel; board: boolean; e: Education | null; boards: RefOption[] }) {
  const [state, action] = useActionState(saveEducationAction, initial);
  const f = state.fieldErrors ?? {};
  const boardId = idFor(boards, e?.boardId, e?.boardName);
  return (
    <form action={action} className={s.form} noValidate>
      <input type="hidden" name="level" value={level} />
      <Status state={state} success="Education details saved." />
      {board
        ? boards.length
          ? <Select name="boardId" label="Board" options={pick("Select", withCurrent(ref(boards), boardId))} defaultValue={boardId ?? ""} />
          // Board list unavailable: show the saved board, and send the id we already have (never a typed name).
          : <><Input label="Board" value={e?.boardName ?? ""} placeholder="Board list unavailable, try again later" disabled readOnly />
              <input type="hidden" name="boardId" value={boardId ?? ""} /></>
        : <Input name="universityName" label="University" defaultValue={e?.universityName ?? ""} />}
      <Input name="institutionName" label={board ? "School name" : "College / institute name"} defaultValue={e?.institutionName ?? ""} error={f.institutionName} />
      <div className={s.grid3}>
        <Input name="passingYear" type="number" inputMode="numeric" label="Passing year" defaultValue={e?.passingYear ?? ""} error={f.passingYear} />
        <Select name="resultStatus" label="Result" options={pick("Select", withCurrent(RESULT_STATUS, e?.resultStatus))} defaultValue={e?.resultStatus ?? ""} />
        <Select name="marksType" label="Marks given as" options={pick("Select", withCurrent(MARKS_TYPE, e?.marksType))} defaultValue={e?.marksType ?? ""} />
      </div>
      <div className={s.grid3}>
        <Input name="marksObtained" type="number" inputMode="decimal" min={0} step="any" label="Marks obtained" defaultValue={e?.marksObtained ?? ""} error={f.marksObtained} />
        <Input name="marksMax" type="number" inputMode="decimal" min={0} step="any" label="Maximum marks" defaultValue={e?.marksMax ?? ""} error={f.marksMax} />
        <Input name="percentage" type="number" inputMode="decimal" min={0} max={100} step="any" label="Percentage" defaultValue={e?.percentage ?? ""} error={f.percentage} />
      </div>
      <div className={s.actions}><Save /></div>
    </form>
  );
}

// ---------- Entrance scores (PUT /entrance-scores/{examCode}) ----------
export function ScoreForm({ exams }: { exams: Opt[] }) {
  const [state, action] = useActionState(saveScoreAction, initial);
  const f = state.fieldErrors ?? {};
  const v = state.values ?? {};
  return (
    <form action={action} className={s.form} noValidate>
      <Status state={state} success="Score saved." />
      <div className={s.grid3}>
        {exams.length
          ? <Select name="examCode" label="Exam" options={pick("Select", exams)} defaultValue={v.examCode ?? ""} error={f.examCode} />
          : <Input name="examCode" label="Exam code" placeholder="e.g. JEE_MAIN" defaultValue={v.examCode} error={f.examCode} />}
        <Input name="examYear" type="number" inputMode="numeric" label="Year" defaultValue={v.examYear ?? String(new Date().getFullYear())} error={f.examYear} />
        <Select name="session" label="Session" options={pick("Select", SESSIONS)} defaultValue={v.session ?? ""} error={f.session} />
      </div>
      <div className={s.grid2}>
        <Input name="score" type="number" inputMode="decimal" step="any" min={0} label="Score / marks" error={f.score} />
        <Input name="percentile" type="number" inputMode="decimal" step="any" min={0} max={100} label="Percentile" error={f.percentile} />
      </div>
      <div className={s.grid3}>
        <Input name="rankOverall" type="number" inputMode="numeric" min={0} label="Overall rank" error={f.rankOverall} />
        <Input name="rankCategory" type="number" inputMode="numeric" min={0} label="Category rank" error={f.rankCategory} />
        <Input name="rollNumber" label="Roll number (optional)" hint="Stored securely, never shown again." autoComplete="off" />
      </div>
      <div className={s.actions}><Save>Save score</Save></div>
    </form>
  );
}

// ---------- Documents (POST /documents, multipart, via the /api proxy) ----------
const MAX_MB = 5;

export function DocumentUploader() {
  const router = useRouter();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function upload(ev: FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    const form = ev.currentTarget;
    const fd = new FormData(form);
    const file = fd.get("file");
    if (!(file instanceof File) || !file.size) { setMsg({ ok: false, text: "Choose a file to upload." }); return; }
    if (file.size > MAX_MB * 1024 * 1024) { setMsg({ ok: false, text: `That file is over ${MAX_MB} MB. Please upload a smaller one.` }); return; }
    setBusy(true); setMsg(null);
    try {
      const res = await fetch("/api/documents", { method: "POST", body: fd });
      if (res.status === 401) { router.push("/login?next=/profile/documents"); return; }
      if (!res.ok) {
        const body = await res.json().catch(() => null) as { message?: string } | null;
        setMsg({ ok: false, text: body?.message ?? "Upload failed. Please try again." });
        toast.error(body?.message ?? "Upload failed. Please try again.", { title: "Couldn't upload" });
        return;
      }
      form.reset();
      setMsg({ ok: true, text: "Uploaded." });
      toast.success("Document uploaded.");
      window.dispatchEvent(new Event(PROFILE_UPDATED));
      router.refresh();
    } catch {
      setMsg({ ok: false, text: "Upload failed. Check your connection and try again." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={upload} className={s.form} noValidate>
      {msg && <p className={msg.ok ? s.success : s.alert} role={msg.ok ? "status" : "alert"}>{msg.text}</p>}
      <div className={s.drop}>
        <Select name="docType" label="Document type" options={DOC_TYPES.map((t) => ({ value: t, label: DOC_LABEL[t] ?? t }))} defaultValue="PHOTO" />
        <label className={s.fileLabel}>File (JPG, PNG or PDF, up to {MAX_MB} MB)
          <input type="file" name="file" accept="image/jpeg,image/png,application/pdf" required />
        </label>
      </div>
      <div className={s.actions}><Button type="submit" variant="primary" loading={busy}>Upload</Button></div>
    </form>
  );
}
