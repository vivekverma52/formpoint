"use client";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { Chip, Icon, Input, Select } from "@/components/ui";
import { STREAMS } from "@/lib/data/sample";
import { FEE_BANDS, PACKAGE_STEPS, RATING_STEPS, SORTS, parseFilters, toQuery } from "@/lib/filters";
import type { DistrictOption } from "@/lib/backend/types";
import type { CourseNameOption } from "@/lib/rankings-live";
import type { CollegeFilters, Stream } from "@/lib/types";
import s from "./FilterPanel.module.css";

/** Caps each real list to the most relevant options -- 421 course names / 886 districts is too many for a flat chip grid; these are already sorted by collegeCount desc from the backend, so "most relevant" just means "take the first N". */
const MAX_CHIP_OPTIONS = 15;

type Key = Exclude<keyof CollegeFilters, "sort" | "page">;

/**
 * URL is the state. Every change replaces the query string, so filtered views are
 * shareable, back-button friendly and rendered on the server. Updates run in a
 * transition so the current results stay interactive while new ones stream in.
 */
function useFilterUrl() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, start] = useTransition();
  const current = parseFilters(Object.fromEntries(params.entries()));
  // SEO landing pages (/colleges/btech-colleges-in-chennai) hand off to /colleges once refined.
  const base = pathname.startsWith("/colleges/") ? "/colleges" : pathname;
  const update = (patch: Partial<CollegeFilters>, seed: Partial<CollegeFilters> = {}) =>
    start(() => router.replace(`${base}${toQuery({ ...seed, ...current, ...patch, page: 1 })}`, { scroll: false }));
  return { current, update, pending };
}

export function FilterPanel({ seed = {}, courses = [], districts = [] }: { seed?: Partial<CollegeFilters>; courses?: CourseNameOption[]; districts?: DistrictOption[] }) {
  const { current: urlF, update, pending } = useFilterUrl();
  const f = { ...seed, ...urlF } as CollegeFilters;
  const [open, setOpen] = useState(true);
  useEffect(() => { if (window.innerWidth < 960) setOpen(false); }, []);

  const toggle = <K extends Key>(key: K, value: CollegeFilters[K]) =>
    update({ [key]: f[key] === value ? undefined : value } as Partial<CollegeFilters>, seed);

  // Course options follow the active stream (Engineering → B.Tech, M.Tech). Real course names
  // carry the backend's real stream_code (ref.stream's codes, which these fake Stream labels
  // already uppercase onto 1:1 -- see app/rankings/page.tsx's own STREAM_CODE comment). Most
  // course rows turned out to have no classified stream at all (degree_id was never seeded for
  // them) -- an earlier version of this showed those under every stream filter to avoid hiding
  // genuinely-unclassified-but-relevant courses, but in practice that just floods every stream
  // with obviously-unrelated ones (e.g. "B.A. (Hons.) History" under Engineering), since
  // unclassified is the majority case, not the exception. A strict match is the honest result:
  // an unclassified course only shows in the unfiltered "all streams" view.
  const stream = STREAMS.find((x) => x.key === f.stream);
  const courseOptions = (stream ? courses.filter((c) => c.streamCode === stream.key.toUpperCase()) : courses)
    .slice(0, MAX_CHIP_OPTIONS);
  const districtOptions = districts.slice(0, MAX_CHIP_OPTIONS);
  const toggleStream = (key: Stream) => {
    const next = f.stream === key ? undefined : key;
    const keepCourse = !next || !f.course || courses.some((c) => c.name === f.course && c.streamCode === next.toUpperCase());
    update({ stream: next, ...(keepCourse ? {} : { course: undefined }) }, seed);
  };
  const toggleDistrict = (d: DistrictOption) => {
    const isActive = f.districtId === d.id;
    update({ city: isActive ? undefined : d.name, districtId: isActive ? undefined : d.id }, seed);
  };

  const group = <K extends Key>(title: string, key: K, opts: readonly { value: CollegeFilters[K]; label: string }[]) => (
    <fieldset className={s.group}>
      <legend>{title}</legend>
      <div className={s.opts}>
        {opts.map((o) => (
          <Chip key={String(o.value)} activeTone="blue" pressed={f[key] === o.value} onClick={() => toggle(key, o.value)}>{o.label}</Chip>
        ))}
      </div>
    </fieldset>
  );

  return (
    <aside className={s.panel} aria-busy={pending}>
      <button type="button" className={s.toggle} aria-expanded={open} aria-controls="filter-body" onClick={() => setOpen((o) => !o)}>
        <span><Icon name="filter" /> Filters</span><Icon name="chevronDown" />
      </button>
      <div id="filter-body" className={s.body} hidden={!open}>
        <fieldset className={s.group}>
          <legend>Stream</legend>
          <div className={s.opts}>
            {STREAMS.map((st) => (
              <Chip key={st.key} activeTone="blue" pressed={f.stream === st.key} onClick={() => toggleStream(st.key)}>{st.label}</Chip>
            ))}
          </div>
        </fieldset>
        <fieldset className={s.group}>
          <legend>{stream ? `${stream.label} courses` : "Course"}</legend>
          <div className={s.opts}>
            {courseOptions.map((c) => (
              <Chip key={c.name} activeTone="blue" pressed={f.course === c.name} onClick={() => toggle("course", c.name)}>{c.name} · {c.collegeCount}</Chip>
            ))}
          </div>
        </fieldset>
        <fieldset className={s.group}>
          <legend>City</legend>
          <div className={s.opts}>
            {districtOptions.map((d) => (
              <Chip key={d.id} activeTone="blue" pressed={f.districtId === d.id} onClick={() => toggleDistrict(d)}>{d.name} · {d.collegeCount}</Chip>
            ))}
          </div>
        </fieldset>
        {group("Annual fee", "fee", FEE_BANDS.map((b) => ({ value: b.id, label: b.label })))}
        {group("Average package", "minPackage", PACKAGE_STEPS.map((p) => ({ value: p, label: `${p} LPA +` })))}
        {group("Rating", "minRating", RATING_STEPS.map((r) => ({ value: r, label: `${r} ★ +` })))}
        {group("Ownership", "ownership", [{ value: "Government" as const, label: "Government" }, { value: "Private" as const, label: "Private" }])}
      </div>
    </aside>
  );
}

/** Search-within-results and sort. Debounced so typing doesn't spam navigations. */
export function ResultsToolbar({ seed = {} }: { seed?: Partial<CollegeFilters> }) {
  const { current, update, pending } = useFilterUrl();
  const [q, setQ] = useState(current.q ?? "");
  useEffect(() => {
    if ((current.q ?? "") === q) return;
    const t = window.setTimeout(() => update({ q: q || undefined }, seed), 300);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);
  return (
    <div className={s.toolbar}>
      <Input label="Filter results" hideLabel type="search" placeholder="Filter by name or city" value={q} onChange={(e) => setQ(e.target.value)} className={s.search} />
      {pending && <span className={s.spinner} role="status" aria-label="Updating results" />}
      <Select label="Sort by" hideLabel options={SORTS.map((o) => ({ value: o.id, label: `Sort: ${o.label}` }))} value={current.sort}
        onChange={(e) => update({ sort: e.target.value as CollegeFilters["sort"] }, seed)} className={s.sort} />
    </div>
  );
}

function labelFor(key: Key, value: unknown): string {
  switch (key) {
    case "fee": return FEE_BANDS.find((b) => b.id === value)?.label ?? String(value);
    case "minPackage": return `${value} LPA+`;
    case "minRating": return `${value}★ +`;
    case "q": return `“${value}”`;
    default: return String(value);
  }
}

/** Removable chips for every active filter. */
export function ActiveFilters({ seed = {} }: { seed?: Partial<CollegeFilters> }) {
  const { current, update } = useFilterUrl();
  const f = { ...seed, ...current };
  const keys: Key[] = ["course", "stream", "city", "state", "ownership", "fee", "minPackage", "minRating", "q"];
  const active = keys.filter((k) => f[k] !== undefined && f[k] !== "");
  if (!active.length) return null;
  return (
    <div className={s.active}>
      {active.map((k) => {
        const v = f[k];
        const label = labelFor(k, v);
        // "city" is a display label paired with the real filter key districtId -- removing
        // one without the other would leave the district filter silently still applied.
        const patch: Partial<CollegeFilters> = k === "city" ? { city: undefined, districtId: undefined } : ({ [k]: undefined } as Partial<CollegeFilters>);
        return <Chip key={k} removable onClick={() => update(patch, { ...seed, ...patch })} aria-label={`Remove filter ${label}`}>{label}</Chip>;
      })}
      <button type="button" className={s.clear} onClick={() => update({ course: undefined, stream: undefined, city: undefined, districtId: undefined, state: undefined, ownership: undefined, fee: undefined, minPackage: undefined, minRating: undefined, q: undefined })}>Clear all</button>
    </div>
  );
}
