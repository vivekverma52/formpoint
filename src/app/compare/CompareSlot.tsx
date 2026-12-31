"use client";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, useTransition, type CSSProperties, type KeyboardEvent } from "react";
import { Icon } from "@/components/ui";
import type { ComparePick } from "@/lib/compare-pool";
import { badgeLetters } from "@/lib/college-names";
import s from "./compare.module.css";

type Props = {
  slot: number;
  hue: string;
  /** Every slot's college id (null when empty) and the picked parameters, to build the next address. */
  slots: (string | null)[];
  p: string;
  /** Shown before typing: colleges students compare most (already-added ones are marked). */
  picks: ComparePick[];
  taken: string[];
  /** A search sent without JavaScript (?q=&at=) arrives with its results already loaded. */
  initialQuery?: string;
  initialItems?: ComparePick[] | null;
};

function addHref(slots: (string | null)[], slot: number, id: string, p: string) {
  const next = [...slots];
  next[slot] = id;
  const sp = new URLSearchParams({ p });
  const ids = next.map((x) => x ?? "").join(",").replace(/,+$/, "");
  if (ids) sp.set("ids", ids);
  return `/compare?${sp}`;
}

/** Narrow screens get a sheet with its own search box, so the keyboard never hides the results. */
function useNarrow() {
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 960px)");
    const on = () => setNarrow(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return narrow;
}

/**
 * An empty slot in the VS bar. Focus it and popular colleges appear at once; type and matches appear as you type
 * ("iit bombay", "aiims", "nit trichy" all work). Pick one and it drops into this slot.
 */
export function CompareSlot({ slot, hue, slots, p, picks, taken, initialQuery = "", initialItems = null }: Props) {
  const router = useRouter();
  const narrow = useNarrow();
  const listId = useId();
  const [q, setQ] = useState(initialQuery);
  const [open, setOpen] = useState(Boolean(initialItems));
  const [items, setItems] = useState<ComparePick[] | null>(initialItems);
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");
  const [active, setActive] = useState(0);
  const [adding, setAdding] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const rootRef = useRef<HTMLDivElement>(null);
  const sheetInput = useRef<HTMLInputElement>(null);

  const typed = q.trim().length >= 2;
  const list = typed ? items ?? [] : picks;

  // Live search, debounced; a newer keystroke cancels the older request.
  useEffect(() => {
    if (!typed) { setStatus("idle"); return; }
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      setStatus("loading");
      try {
        const res = await fetch(`/api/compare/search?q=${encodeURIComponent(q.trim())}`, { signal: ctrl.signal });
        const data = (await res.json()) as { ok: boolean; items: ComparePick[] };
        setItems(data.items ?? []);
        setStatus(data.ok || data.items?.length ? "idle" : "error");
        setActive(0);
      } catch (e) {
        if ((e as Error).name !== "AbortError") setStatus("error");
      }
    }, 200);
    return () => { clearTimeout(t); ctrl.abort(); };
  }, [q, typed]);

  // Click outside closes the list (desktop; the sheet has its own backdrop).
  useEffect(() => {
    if (!open || narrow) return;
    const off = (e: MouseEvent) => { if (!rootRef.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", off);
    return () => document.removeEventListener("mousedown", off);
  }, [open, narrow]);

  useEffect(() => { if (open && narrow) sheetInput.current?.focus(); }, [open, narrow]);

  function choose(c: ComparePick | undefined) {
    if (!c || taken.includes(c.id)) return;
    setAdding(c.label);
    setOpen(false);
    startTransition(() => router.push(addHref(slots, slot, c.id, p), { scroll: false }));
  }

  function onKey(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown") { e.preventDefault(); setOpen(true); setActive((i) => Math.min(i + 1, list.length - 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((i) => Math.max(i - 1, 0)); }
    else if (e.key === "Enter") { e.preventDefault(); choose(list[active] ?? list[0]); }
    else if (e.key === "Escape") { setOpen(false); (e.target as HTMLInputElement).blur(); }
  }

  const busy = pending && adding;
  const ids = slots.map((x) => x ?? "").join(",").replace(/,+$/, "");

  const panel = (
    <div className={s.drop} data-sheet={narrow ? "" : undefined} role="dialog" aria-label={`Add college ${slot + 1}`}>
      {narrow && (
        <div className={s.sheetHead}>
          <label className={s.search} style={{ "--hue": hue } as CSSProperties}>
            <Icon name="search" size={15} />
            <input ref={sheetInput} type="search" value={q} onChange={(e) => { setQ(e.target.value); setActive(0); }} onKeyDown={onKey}
              placeholder="Try IIT Bombay, AIIMS, NIT Trichy" autoComplete="off" aria-label={`Search a college for slot ${slot + 1}`}
              role="combobox" aria-expanded aria-controls={listId} />
          </label>
          <button type="button" className={s.dropClose} onClick={() => setOpen(false)} aria-label="Close"><Icon name="close" size={16} /></button>
        </div>
      )}
      <div className={s.dropHead}>
        <span>
          {!typed ? <><Icon name="star" size={12} />Popular picks</>
            : status === "loading" && !items ? "Searching…"
            : status === "error" ? "The college directory isn’t reachable right now"
            : list.length ? <>Best matches for “{q.trim()}”</>
            : <>No colleges match “{q.trim()}”</>}
        </span>
        {status === "loading" && <span className={s.spinner} aria-hidden />}
      </div>
      {list.length > 0 ? (
        <ul className={s.results} id={listId} role="listbox" aria-label="Colleges">
          {list.map((c, i) => {
            const added = taken.includes(c.id);
            return (
              <li key={c.id} role="option" aria-selected={i === active} aria-disabled={added || undefined} data-active={i === active ? "" : undefined}
                onMouseEnter={() => setActive(i)} onMouseDown={(e) => e.preventDefault()} onClick={() => choose(c)}>
                <span className={s.resBadge} aria-hidden>{badgeLetters(c.label)}</span>
                <span className={s.resName}>
                  <b>{c.label}</b>
                  <small>{[c.label !== c.name ? c.name : null, c.place].filter(Boolean).join(" · ")}</small>
                </span>
                {c.ranked && !added && <span className={s.ranked}>Ranked</span>}
                {added ? <span className={s.added}><Icon name="check" size={13} />Added</span> : <span className={s.add}>Add</span>}
              </li>
            );
          })}
        </ul>
      ) : typed && status !== "loading" ? (
        <p className={s.dropEmpty}>Try the short name (IIT, IIM, NIT, AIIMS) or the city, e.g. “IIT Madras” or “Pune”.</p>
      ) : null}
    </div>
  );

  return (
    <div ref={rootRef} className={s.slot} data-busy={busy ? "" : undefined}>
      <span className={s.slotLabel}><span className={s.slotPlus} aria-hidden>+</span>College {slot + 1}</span>
      {busy ? (
        <span className={s.adding}><span className={s.spinner} aria-hidden />Adding {adding}…</span>
      ) : (
        <form action="/compare" method="get" className={s.search} role="search" onSubmit={(e) => { e.preventDefault(); choose(list[active] ?? list[0]); }}>
          <input type="hidden" name="p" value={p} />
          {ids && <input type="hidden" name="ids" value={ids} />}
          <input type="hidden" name="at" value={slot} />
          <input type="search" name="q" value={q} autoComplete="off" placeholder="Search a college"
            onChange={(e) => { setQ(e.target.value); setOpen(true); setActive(0); }} onFocus={() => setOpen(true)} onKeyDown={onKey}
            readOnly={narrow} aria-label={`Search a college for slot ${slot + 1}`}
            role="combobox" aria-expanded={open} aria-controls={listId} aria-autocomplete="list" />
          <button type="submit" aria-label="Search"><Icon name="search" size={15} /></button>
        </form>
      )}
      {open && !busy && (narrow ? <div className={s.sheetBack} onClick={() => setOpen(false)}>{<div onClick={(e) => e.stopPropagation()}>{panel}</div>}</div> : panel)}
    </div>
  );
}
