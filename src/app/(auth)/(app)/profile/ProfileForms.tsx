"use client";
import { CalendarDays, CheckCircle2, Copy, CopyCheck, FileUp, HeartHandshake, IdCard, Save as SaveIcon, Trophy, UploadCloud, UserRound, UsersRound } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Fragment, useActionState, useEffect, useState, type FormEvent, type ReactNode } from "react";
import { useFormToast, useToast } from "@/components/ui";
import { SectionCard } from "@/components/app-shell/SectionCard";
import { PROFILE_UPDATED } from "@/components/layout/AccountButton";
import { Alert } from "@/components/shadcn/alert";
import { Badge } from "@/components/shadcn/badge";
import { Button } from "@/components/shadcn/button";
import { Checkbox, FieldGroup, Input, Select } from "@/components/shadcn/field";
import type { Address, AddressType, AutofillProfile, Education, EducationLevel, RefOption } from "@/lib/backend/types";
import { DOC_TYPES, toRefOptions } from "@/lib/backend/types";
import { BLOOD_GROUP, DOC_LABEL, GENDER, MARITAL_STATUS, MARKS_TYPE, RELIGION, RESULT_STATUS, SESSIONS, passingYearOptions, withCurrent } from "@/lib/profile-options";
import type { FormState } from "@/app/(auth)/actions";
import { nameParts } from "@/lib/names";
import { DEFAULT_NATIONALITY, NATIONALITY } from "@/lib/nationalities";
import { cn } from "@/lib/utils";
import { addressSchema, coreSchema, educationSchema, scoreSchema, type FieldErrors } from "@/lib/validation/profile";
import { saveAddressAction, saveCoreAction, saveEducationAction, saveScoreAction } from "./actions";
import { useZodForm } from "./useZodForm";

const initial: FormState = {};
type Opt = { value: string; label: string };
const pick = (label: string, opts: Opt[]): Opt[] => [{ value: "", label }, ...opts];
const ref = (list: RefOption[]): Opt[] => list.map((r) => ({ value: r.code, label: r.name }));
/** The saved option's id: the stored id if we have it, else the option whose name matches the name the backend returned. */
const idFor = (list: RefOption[], id: string | null | undefined, name: string | null | undefined) =>
  id || (name ? list.find((r) => r.name.trim().toLowerCase() === name.trim().toLowerCase())?.code : undefined) || null;

/** Every profile field sits on this one grid (3 columns on desktop, 2 on tablets, 1 on phones), so all fields are the
 * same width and line up across sections and tabs. A section's fields flow through one grid; don't mix in 2-column rows. */
const fields = "grid gap-4 sm:grid-cols-2 lg:grid-cols-3";
const formCls = "grid gap-7";

function Save({ children = "Save", pending }: { children?: string; pending: boolean }) {
  return <Button variant="primary" type="submit" loading={pending} size="lg">{!pending && <SaveIcon aria-hidden />}{children}</Button>;
}

/** Form footer: a hairline, an optional note, the submit button on the right. */
function Actions({ note, children }: { note?: ReactNode; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
      <p className="m-0 max-w-[52ch] text-[13px] text-muted-foreground">{note}</p>
      {children}
    </div>
  );
}

/** Success is announced by a toast only; a save error shows inline above the form (and stays until the next try). */
function Status({ state, success = "Saved." }: { state: FormState; success?: string }) {
  useFormToast(state, success, { errors: false });
  // Tell the header ring to re-read the completion percentage.
  useEffect(() => { if (state.done) window.dispatchEvent(new Event(PROFILE_UPDATED)); }, [state]);
  return (
    <AnimatePresence initial={false}>
      {state.error && (
        <motion.div key="e" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}>
          <Alert tone="error">{state.error}</Alert>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// ---------- Student and parents (PUT /autofill-profile/core: full overwrite, so every field is always submitted) ----------
/** How much of a card is still to fill in, judged by the details most forms ask for. */
function CardStatus({ values }: { values: unknown[] }) {
  const left = values.filter((v) => v === null || v === undefined || v === "").length;
  return left ? <Badge variant="warning">{left} to fill</Badge> : <Badge variant="success"><CheckCircle2 aria-hidden /> Complete</Badge>;
}

/** One form in four cards. They share one save button because the backend replaces all these details on every save. */
export function PersonalForm({ p, phone, states, categories }: { p: AutofillProfile | null; phone: string; states: RefOption[]; categories: RefOption[] }) {
  const [state, action, pending] = useActionState(saveCoreAction, initial);
  const [pwd, setPwd] = useState(Boolean(p?.isPwd));
  const [dirty, setDirty] = useState(false);
  const { errors: f, form } = useZodForm(coreSchema, state, action);
  useEffect(() => { if (state.done) setDirty(false); }, [state]);
  // Saved parts, or a split of the old single fullName for profiles saved before the name split.
  const saved = nameParts(p);
  return (
    <form action={action} {...form} onChange={(e) => { setDirty(true); form.onChange(e); }} noValidate
      // Keeps a field that gets focus clear of the sticky tabs above and the save bar below.
      className="grid gap-5 [&_:is(input,select)]:scroll-mt-44 [&_:is(input,select)]:scroll-mb-32">
      <SectionCard id="student" icon={<UserRound />} title="Student details" contentClassName="grid gap-4"
        description="About you. Use the spellings on your Class 10 marksheet; forms check them against it."
        action={<CardStatus values={[saved.first, p?.dateOfBirth, p?.gender, phone, p?.nationality]} />}>
        <input type="hidden" name="savedPhone" value={phone} />
        {saved.guessed && (
          <Alert tone="info">We&apos;ve split your saved name, <b>{p?.fullName}</b>, into first, middle and last name. Check it and save.</Alert>
        )}
        <div className={fields}>
          <Input name="firstName" label="First name" autoComplete="given-name" maxLength={50} defaultValue={saved.first} error={f.firstName} />
          <Input name="middleName" label="Middle name (optional)" autoComplete="additional-name" maxLength={50}
            defaultValue={saved.middle} error={f.middleName} />
          <Input name="lastName" label="Last name (optional)" hint="Leave blank if you have only one name." autoComplete="family-name" maxLength={50}
            defaultValue={saved.last} error={f.lastName} />
          <Input name="dateOfBirth" type="date" label="Date of birth" autoComplete="bday" defaultValue={p?.dateOfBirth ?? ""} error={f.dateOfBirth} />
          <Select name="gender" label="Gender" options={pick("Select", withCurrent(GENDER, p?.gender))} defaultValue={p?.gender ?? ""} error={f.gender} />
          <Input name="phone" type="tel" inputMode="tel" label="Student's mobile number" hint="Exam OTPs and alerts go to this number."
            autoComplete="tel" placeholder="98765 43210" defaultValue={phone} error={f.phone} />
          <Select name="nationality" label="Nationality" hint="As on your passport, if not Indian."
            options={withCurrent(NATIONALITY, p?.nationality)} defaultValue={p?.nationality ?? DEFAULT_NATIONALITY} error={f.nationality} />
          <Select name="maritalStatus" label="Marital status" options={pick("Select", withCurrent(MARITAL_STATUS, p?.maritalStatus))} defaultValue={p?.maritalStatus ?? ""} error={f.maritalStatus} />
          <Select name="bloodGroup" label="Blood group" options={pick("Select", withCurrent(BLOOD_GROUP, p?.bloodGroup))} defaultValue={p?.bloodGroup ?? ""} error={f.bloodGroup} />
        </div>
        <p className="m-0 text-[13px] text-muted-foreground">
          Forms also use your account&apos;s email{p?.email && <> (<b className="font-medium text-soft">{p.email}</b>)</>}.{" "}
          <Link href="/profile/account" className="font-semibold text-primary underline-offset-2 hover:underline">Change it in Account settings</Link>
        </p>
      </SectionCard>

      <SectionCard id="parents" icon={<UsersRound />} tone="violet" title="Parents and family" description="Your parents' names as printed on your marksheet."
        action={<CardStatus values={[p?.fatherName, p?.motherName, p?.parentAltPhone, p?.annualFamilyIncomeInr]} />}>
        <div className={fields}>
          <Input name="fatherName" label="Father's name" maxLength={100} defaultValue={p?.fatherName ?? ""} error={f.fatherName} />
          <Input name="motherName" label="Mother's name" maxLength={100} defaultValue={p?.motherName ?? ""} error={f.motherName} />
          <Input name="parentAltPhone" type="tel" inputMode="tel" label="Parent's mobile number" hint="Not your own number." placeholder="98765 43210"
            defaultValue={p?.parentAltPhone ?? ""} error={f.parentAltPhone} />
          <Input name="annualFamilyIncomeInr" type="number" inputMode="numeric" min={0} label="Annual family income (₹)" hint="Whole family, for one year."
            defaultValue={p?.annualFamilyIncomeInr ?? ""} error={f.annualFamilyIncomeInr} />
        </div>
      </SectionCard>

      <SectionCard id="category" icon={<HeartHandshake />} tone="green" title="Category and reservation" contentClassName="grid gap-4"
        description="Used for reserved seats, fee concessions and scholarships. Match your certificates."
        action={<CardStatus values={[p?.categoryCode, p?.domicileStateCode]} />}>
        <div className={fields}>
          {categories.length
            ? <Select name="categoryCode" label="Category" options={pick("Select", withCurrent(ref(categories), p?.categoryCode))} defaultValue={p?.categoryCode ?? ""} error={f.categoryCode} />
            : <Input name="categoryCode" label="Category" placeholder="e.g. GEN, OBC-NCL, SC, ST, EWS" defaultValue={p?.categoryCode ?? ""} error={f.categoryCode} />}
          <Input name="subCategory" label="Sub-category (optional)" defaultValue={p?.subCategory ?? ""} error={f.subCategory} />
          {states.length
            ? <Select name="domicileStateCode" label="Domicile state" options={pick("Select", withCurrent(ref(states), p?.domicileStateCode))} defaultValue={p?.domicileStateCode ?? ""} error={f.domicileStateCode} />
            : <Input name="domicileStateCode" label="Domicile state code" defaultValue={p?.domicileStateCode ?? ""} error={f.domicileStateCode} />}
          <Select name="religion" label="Religion" options={pick("Select", withCurrent(RELIGION, p?.religion))} defaultValue={p?.religion ?? ""} error={f.religion} />
          <Input name="minorityStatus" label="Minority status (optional)" defaultValue={p?.minorityStatus ?? ""} error={f.minorityStatus} />
        </div>
        <Checkbox name="isPwd" checked={pwd} onChange={(e) => setPwd(e.target.checked)} label="I am a person with a disability (PwD)"
          description="Many exams have reserved seats and fee waivers for PwD candidates." />
        <AnimatePresence initial={false}>
          {pwd && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="-m-1 overflow-hidden p-1">
              <div className={fields}>
                <Input name="pwdType" label="Type of disability" defaultValue={p?.pwdType ?? ""} error={f.pwdType} />
                <Input name="pwdPercent" type="number" inputMode="decimal" min={0} max={100} label="Disability percentage" defaultValue={p?.pwdPercent ?? ""} error={f.pwdPercent} />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </SectionCard>

      <SectionCard id="ids" icon={<IdCard />} tone="amber" title="ID numbers" description="Only some forms ask for these. We never ask for your Aadhaar number."
        action={<Badge variant="secondary">Optional</Badge>}>
        <div className={fields}>
          <Input name="panNumber" label="PAN" placeholder="ABCDE1234F" autoCapitalize="characters" maxLength={10} defaultValue={p?.panNumber ?? ""} error={f.panNumber} />
          <Input name="dlNumber" label="Driving licence" placeholder="MH12 20190012345" autoCapitalize="characters" maxLength={20} defaultValue={p?.dlNumber ?? ""} error={f.dlNumber} />
        </div>
      </SectionCard>

      <div className="sticky bottom-3 z-10 grid gap-3 rounded-2xl border border-border bg-card/95 p-3 pl-5 shadow-lg backdrop-blur-md">
        <Status state={state} success="Your details are saved." />
        <div className="flex items-center justify-between gap-3">
          <p className="m-0 text-[13px] text-muted-foreground" aria-live="polite">{dirty ? "You have unsaved changes." : "One save covers all four sections."}</p>
          <Save pending={pending}>Save details</Save>
        </div>
      </div>
    </form>
  );
}

// ---------- Address (PUT /autofill-profile/addresses/{type}) ----------
/** District dropdown, loaded from /ref/districts for the chosen state (public, via the /api proxy). */
function DistrictSelect({ stateCode, currentId, currentName, error, label = "District" }: {
  stateCode: string; currentId: string | null; currentName: string | null; error?: string; label?: string;
}) {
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
    <Select name="districtId" label={label} disabled={!stateCode || list === null} error={error}
      options={pick(!stateCode ? "Choose a state first" : list === null ? "Loading…" : "Select", opts)} defaultValue={current ?? ""} key={`${stateCode}-${list?.length ?? "x"}`} />
  );
}

const ADDRESS_FIELDS = ["line1", "line2", "village", "taluka", "city", "pincode", "stateCode", "districtId"] as const;

export function AddressForm({ type, a, states, copyFrom }: { type: AddressType; a: Address | null; states: RefOption[]; copyFrom?: Address | null }) {
  const [state, action, pending] = useActionState(saveAddressAction, initial);
  const [vals, setVals] = useState<Address | null>(a);
  const [stateCode, setStateCode] = useState(a?.stateCode ?? "");
  const [formKey, setFormKey] = useState(0);
  // Which button sent the form: "Save as both addresses" (permanent form only) also saves it as the correspondence address.
  const [both, setBoth] = useState(false);
  // What this form last sent, to tell its own save apart from one made by the other address form.
  const [sent, setSent] = useState<FormData | null>(null);
  const { errors: f, form } = useZodForm(addressSchema, state, (fd) => { setSent(fd); action(fd); });
  const show = (next: Address | null) => { setVals(next); setStateCode(next?.stateCode ?? ""); setFormKey((k) => k + 1); };
  const copy = () => { if (copyFrom) show(copyFrom); };
  // A saved address that isn't what this form sent (say, "Save as both" on the permanent form) re-fills the fields.
  // This form's own save already shows its values, so it doesn't re-fill (that would reload the district list).
  const saved = JSON.stringify(a);
  const [seen, setSeen] = useState(saved);
  if (saved !== seen) {
    setSeen(saved);
    const own = a && sent && ADDRESS_FIELDS.every((k) => String(a[k] ?? "").trim() === String(sent.get(k) ?? "").trim());
    if (!own) show(a);
  }
  return (
    <form action={action} {...form} className="grid gap-4" noValidate>
      <input type="hidden" name="type" value={type} />
      <Status state={state} success={both ? "Saved as both your permanent and correspondence address." : "Address saved."} />
      {copyFrom && (
        <div>
          <Button type="button" variant="secondary" size="sm" onClick={copy} className="rounded-full"><Copy aria-hidden /> Same as permanent address</Button>
        </div>
      )}
      {/* Keyed so a copied or newly saved address re-fills the fields; the form and its status stay mounted. */}
      <Fragment key={formKey}>
        <Input name="line1" label="House no., building, street" autoComplete="address-line1" defaultValue={vals?.line1 ?? ""} error={f.line1} />
        <Input name="line2" label="Area, locality (optional)" autoComplete="address-line2" defaultValue={vals?.line2 ?? ""} error={f.line2} />
        <div className={fields}>
          <Input name="village" label="Village (optional)" defaultValue={vals?.village ?? ""} error={f.village} />
          <Input name="taluka" label="Taluka / tehsil (optional)" defaultValue={vals?.taluka ?? ""} error={f.taluka} />
          <Input name="city" label="City / town" autoComplete="address-level2" defaultValue={vals?.city ?? ""} error={f.city} />
          <Input name="pincode" label="PIN code" inputMode="numeric" maxLength={6} autoComplete="postal-code" defaultValue={vals?.pincode ?? ""} error={f.pincode} />
          {states.length
            ? <Select name="stateCode" label="State" options={pick("Select", withCurrent(ref(states), stateCode))} value={stateCode} onChange={(e) => setStateCode(e.target.value)} error={f.stateCode} />
            : <Input name="stateCode" label="State code" defaultValue={stateCode} onChange={(e) => setStateCode(e.target.value)} error={f.stateCode} />}
          <DistrictSelect stateCode={stateCode} currentId={vals?.districtId ?? null} error={f.districtId}
            currentName={vals && vals.stateCode === stateCode ? vals.district ?? null : null} />
        </div>
      </Fragment>
      <Actions note={type === "PERMANENT" ? "Get your post at this address too? Save it as both, and your correspondence address is filled in for you." : undefined}>
        {/* "Save address" comes first in the markup, so Enter in a field presses it; row-reverse shows it on the right. */}
        <div className="flex flex-row-reverse flex-wrap gap-2">
          <Button variant="primary" type="submit" size="lg" loading={pending && !both} disabled={pending} onClick={() => setBoth(false)}>
            {!(pending && !both) && <SaveIcon aria-hidden />}Save address
          </Button>
          {type === "PERMANENT" && (
            <Button type="submit" name="also" value="CORRESPONDENCE" variant="secondary" size="lg" loading={pending && both} disabled={pending} onClick={() => setBoth(true)}>
              {!(pending && both) && <CopyCheck aria-hidden />}Save as both addresses
            </Button>
          )}
        </div>
      </Actions>
    </form>
  );
}

// ---------- Education (PUT /autofill-profile/education/{level}) ----------
/** CGPA scales: 10 is the norm; some universities grade out of 5 or 4. */
const CGPA_SCALES: Opt[] = ["10", "5", "4"].map((v) => ({ value: v, label: `Out of ${v}` }));

/**
 * The result boxes for the chosen "Marks given as". The backend keeps a CGPA in the same fields as marks:
 * marksObtained is the CGPA and marksMax its scale. It has no field for a letter grade, so a grade gets a percentage only.
 * `e` is the saved result, passed only when it was saved as this same type.
 */
function MarksFields({ type, e, f }: { type: string; e: Education | null; f: FieldErrors }) {
  if (type === "CGPA") {
    const scale = e?.marksMax != null ? String(e.marksMax) : null;
    return (
      <div className={fields}>
        <Input name="marksObtained" type="number" inputMode="decimal" min={0} max={10} step="any" label="CGPA" placeholder="e.g. 8.6"
          defaultValue={e?.marksObtained ?? ""} error={f.marksObtained} />
        <Select name="marksMax" label="CGPA out of" options={withCurrent(CGPA_SCALES, scale)} defaultValue={scale ?? "10"} error={f.marksMax} />
        <Input name="percentage" type="number" inputMode="decimal" min={0} max={100} step="any" label="Equivalent percentage (optional)"
          hint="Only if your marksheet gives one." defaultValue={e?.percentage ?? ""} error={f.percentage} />
      </div>
    );
  }
  if (type === "GRADE") {
    return (
      <div className={fields}>
        <Input name="percentage" type="number" inputMode="decimal" min={0} max={100} step="any" label="Percentage (optional)"
          hint="If your marksheet gives one with the grade." defaultValue={e?.percentage ?? ""} error={f.percentage} />
      </div>
    );
  }
  return (
    <div className={fields}>
      <Input name="marksObtained" type="number" inputMode="decimal" min={0} step="any" label="Marks obtained" defaultValue={e?.marksObtained ?? ""} error={f.marksObtained} />
      <Input name="marksMax" type="number" inputMode="decimal" min={0} step="any" label="Maximum marks" defaultValue={e?.marksMax ?? ""} error={f.marksMax} />
      <Input name="percentage" type="number" inputMode="decimal" min={0} max={100} step="any" label="Percentage" defaultValue={e?.percentage ?? ""} error={f.percentage} />
    </div>
  );
}

export function EducationForm({ level, board, e, boards, states }: {
  level: EducationLevel; board: boolean; e: Education | null; boards: RefOption[]; states: RefOption[];
}) {
  const [state, action, pending] = useActionState(saveEducationAction, initial);
  const { errors: f, form } = useZodForm(educationSchema, state, action);
  const boardId = idFor(boards, e?.boardId, e?.boardName);
  // Where the school/college is: the district list follows the chosen state.
  const [stateCode, setStateCode] = useState(e?.stateCode ?? "");
  const where = board ? "School" : "College";
  // "Marks given as" picks the boxes below it. Marks saved before it was asked for count as percentage / marks.
  const savedType = e?.marksType ?? (e?.marksObtained != null || e?.percentage != null ? "PERCENT" : "");
  const [marksType, setMarksType] = useState(savedType);
  return (
    <form action={action} {...form} className="grid gap-4" noValidate>
      <input type="hidden" name="level" value={level} />
      <Status state={state} success="Education details saved." />
      <div className={fields}>
        {board
          ? boards.length
            ? <Select name="boardId" label="Board" options={pick("Select", withCurrent(ref(boards), boardId))} defaultValue={boardId ?? ""} error={f.boardId} />
            // Board list unavailable: show the saved board, and send the id we already have (never a typed name).
            : <><Input label="Board" value={e?.boardName ?? ""} placeholder="Board list unavailable, try again later" disabled readOnly />
                <input type="hidden" name="boardId" value={boardId ?? ""} /></>
          : <Input name="universityName" label="University" defaultValue={e?.universityName ?? ""} error={f.universityName} />}
        <Input name="institutionName" label={board ? "School name" : "College / institute name"} defaultValue={e?.institutionName ?? ""} error={f.institutionName} />
        <Input name="rollNumber" label={board ? "Board roll number (optional)" : "Roll / enrolment number (optional)"} autoComplete="off" maxLength={30}
          defaultValue={e?.rollNumber ?? ""} error={f.rollNumber} />
        {states.length
          ? <Select name="stateCode" label={`${where} state`} options={pick("Select", withCurrent(ref(states), stateCode))} value={stateCode}
              onChange={(ev) => setStateCode(ev.target.value)} error={f.stateCode} />
          : <Input name="stateCode" label={`${where} state code`} defaultValue={stateCode} onChange={(ev) => setStateCode(ev.target.value)} error={f.stateCode} />}
        <DistrictSelect label={`${where} district`} stateCode={stateCode} currentId={e?.districtId ?? null} error={f.districtId}
          currentName={e && e.stateCode === stateCode ? e.district ?? null : null} />
        <Select name="passingYear" label="Passing year" options={pick("Select", withCurrent(passingYearOptions(), e?.passingYear ? String(e.passingYear) : null))}
          defaultValue={e?.passingYear ? String(e.passingYear) : ""} error={f.passingYear} />
        <Select name="resultStatus" label="Result" options={pick("Select", withCurrent(RESULT_STATUS, e?.resultStatus))} defaultValue={e?.resultStatus ?? ""} error={f.resultStatus} />
        <Select name="marksType" label="Marks given as" options={pick("Select", withCurrent(MARKS_TYPE, marksType))} value={marksType}
          onChange={(ev) => setMarksType(ev.target.value)} error={f.marksType} />
      </div>
      {/* Only the boxes for the chosen kind of result; boxes that aren't shown aren't sent, so they save as blank. */}
      <AnimatePresence initial={false} mode="wait">
        {marksType && (
          <motion.div key={marksType} initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
            className="-m-1 overflow-hidden p-1">
            <MarksFields type={marksType} e={marksType === savedType ? e : null} f={f} />
          </motion.div>
        )}
      </AnimatePresence>
      <Actions><Save pending={pending} /></Actions>
    </form>
  );
}

// ---------- Entrance scores (PUT /entrance-scores/{examCode}) ----------
export function ScoreForm({ exams }: { exams: Opt[] }) {
  const [state, action, pending] = useActionState(saveScoreAction, initial);
  const { errors: f, form } = useZodForm(scoreSchema, state, action, { resetOnDone: true });
  const v = state.values ?? {};
  return (
    <form action={action} {...form} className={formCls} noValidate>
      <Status state={state} success="Score saved." />
      <FieldGroup title="Exam" icon={<CalendarDays />}>
        <div className={fields}>
          {exams.length
            ? <Select name="examCode" label="Exam" options={pick("Select", exams)} defaultValue={v.examCode ?? ""} error={f.examCode} />
            : <Input name="examCode" label="Exam code" placeholder="e.g. JEE_MAIN" defaultValue={v.examCode} error={f.examCode} />}
          <Input name="examYear" type="number" inputMode="numeric" label="Year" defaultValue={v.examYear ?? String(new Date().getFullYear())} error={f.examYear} />
          <Select name="session" label="Session" options={pick("Select", SESSIONS)} defaultValue={v.session ?? ""} error={f.session} />
        </div>
      </FieldGroup>
      <FieldGroup title="Result" icon={<Trophy />}>
        <div className={fields}>
          <Input name="score" type="number" inputMode="decimal" step="any" min={0} label="Score / marks" error={f.score} />
          <Input name="percentile" type="number" inputMode="decimal" step="any" min={0} max={100} label="Percentile" error={f.percentile} />
          <Input name="rankOverall" type="number" inputMode="numeric" min={0} label="Overall rank" error={f.rankOverall} />
          <Input name="rankCategory" type="number" inputMode="numeric" min={0} label="Category rank" error={f.rankCategory} />
          <Input name="rollNumber" label="Roll number (optional)" hint="Stored securely, never shown again." autoComplete="off" maxLength={30} error={f.rollNumber} />
        </div>
      </FieldGroup>
      <Actions><Save pending={pending}>Save score</Save></Actions>
    </form>
  );
}

// ---------- Documents (POST /documents, multipart, via the /api proxy) ----------
const MAX_MB = 5;

export function DocumentUploader() {
  const router = useRouter();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  // Same rule as the other profile forms: success is a toast, an error shows inline (never both).
  const [error, setError] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [drag, setDrag] = useState(false);

  async function upload(ev: FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    const form = ev.currentTarget;
    const fd = new FormData(form);
    const file = fd.get("file");
    if (!(file instanceof File) || !file.size) { setError("Choose a file to upload."); return; }
    if (file.size > MAX_MB * 1024 * 1024) { setError(`That file is over ${MAX_MB} MB. Please upload a smaller one.`); return; }
    setBusy(true); setError(null);
    try {
      const res = await fetch("/api/documents", { method: "POST", body: fd });
      if (res.status === 401) { router.push("/login?next=/profile/documents"); return; }
      if (!res.ok) {
        const body = await res.json().catch(() => null) as { message?: string } | null;
        setError(body?.message ?? "Upload failed. Please try again.");
        return;
      }
      form.reset();
      setFileName(null);
      toast.success("Document uploaded.");
      window.dispatchEvent(new Event(PROFILE_UPDATED));
      router.refresh();
    } catch {
      setError("Upload failed. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={upload} className="grid gap-4" noValidate>
      {error && <Alert tone="error">{error}</Alert>}
      <Select name="docType" label="Document type" options={DOC_TYPES.map((t) => ({ value: t, label: DOC_LABEL[t] ?? t }))} defaultValue="PHOTO" className="sm:max-w-sm" />
      {/* The whole drop zone is the file input's label: click or drop a file on it. */}
      <label onDragEnter={() => setDrag(true)} onDragLeave={() => setDrag(false)} onDrop={() => setDrag(false)}
        className={cn("relative grid cursor-pointer place-items-center gap-2 rounded-2xl border-2 border-dashed px-6 py-10 text-center transition-all",
          drag ? "scale-[1.01] border-primary bg-primary/8" : fileName ? "border-success/50 bg-success/6" : "border-input bg-background/40 hover:border-primary/50 hover:bg-primary/5")}>
        <motion.span animate={drag ? { y: -4, scale: 1.08 } : { y: 0, scale: 1 }} className={cn("grid size-14 place-items-center rounded-2xl", fileName ? "bg-success/15 text-success" : "bg-primary/12 text-primary")}>
          {fileName ? <FileUp className="size-6" aria-hidden /> : <UploadCloud className="size-6" aria-hidden />}
        </motion.span>
        <span className="text-[15px] font-semibold text-foreground">{fileName ?? "Drop a file here, or click to browse"}</span>
        <span className="text-[13px] text-muted-foreground">JPG, PNG or PDF, up to {MAX_MB} MB</span>
        <input type="file" name="file" accept="image/jpeg,image/png,application/pdf" required
          onChange={(e) => setFileName(e.target.files?.[0]?.name ?? null)}
          className="absolute inset-0 cursor-pointer opacity-0" aria-label={`File (JPG, PNG or PDF, up to ${MAX_MB} MB)`} />
      </label>
      <Actions note="Clear, well-lit scans work best."><Button variant="primary" type="submit" size="lg" loading={busy}>{!busy && <UploadCloud aria-hidden />}Upload</Button></Actions>
    </form>
  );
}

