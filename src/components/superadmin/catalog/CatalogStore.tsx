"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  newId,
  seedCatalog,
  type CatalogCity,
  type CatalogCollege,
  type CatalogCourse,
  type CatalogFeeBand,
  type CatalogFilterConfig,
  type CatalogState,
  type CatalogStream,
} from "./dummy-catalog";

interface CatalogApi {
  state: CatalogState;
  upsertStream: (row: Omit<CatalogStream, "id"> & { id?: string }) => void;
  upsertCourse: (row: Omit<CatalogCourse, "id"> & { id?: string }) => void;
  upsertCollege: (row: Omit<CatalogCollege, "id"> & { id?: string }) => void;
  upsertCity: (row: Omit<CatalogCity, "id"> & { id?: string }) => void;
  setFilters: (filters: CatalogFilterConfig) => void;
  upsertFeeBand: (band: CatalogFeeBand) => void;
  removeFeeBand: (id: string) => void;
}

const Ctx = createContext<CatalogApi | null>(null);

function replaceById<T extends { id: string }>(list: T[], row: T): T[] {
  const i = list.findIndex((x) => x.id === row.id);
  if (i < 0) return [...list, row];
  const next = list.slice();
  next[i] = row;
  return next;
}

export function CatalogProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<CatalogState>(() => seedCatalog());

  const upsertStream = useCallback((row: Omit<CatalogStream, "id"> & { id?: string }) => {
    const full: CatalogStream = { ...row, id: row.id ?? newId("str") };
    setState((s) => ({ ...s, streams: replaceById(s.streams, full).sort((a, b) => a.sortOrder - b.sortOrder) }));
  }, []);

  const upsertCourse = useCallback((row: Omit<CatalogCourse, "id"> & { id?: string }) => {
    const full: CatalogCourse = { ...row, id: row.id ?? newId("crs") };
    setState((s) => ({ ...s, courses: replaceById(s.courses, full).sort((a, b) => a.sortOrder - b.sortOrder) }));
  }, []);

  const upsertCollege = useCallback((row: Omit<CatalogCollege, "id"> & { id?: string }) => {
    const full: CatalogCollege = { ...row, id: row.id ?? newId("col") };
    setState((s) => ({ ...s, colleges: replaceById(s.colleges, full) }));
  }, []);

  const upsertCity = useCallback((row: Omit<CatalogCity, "id"> & { id?: string }) => {
    const full: CatalogCity = { ...row, id: row.id ?? newId("cty") };
    setState((s) => ({ ...s, cities: replaceById(s.cities, full) }));
  }, []);

  const setFilters = useCallback((filters: CatalogFilterConfig) => {
    setState((s) => ({ ...s, filters }));
  }, []);

  const upsertFeeBand = useCallback((band: CatalogFeeBand) => {
    setState((s) => {
      const i = s.filters.feeBands.findIndex((b) => b.id === band.id);
      const feeBands = i < 0
        ? [...s.filters.feeBands, band]
        : s.filters.feeBands.map((b, idx) => (idx === i ? band : b));
      return { ...s, filters: { ...s.filters, feeBands } };
    });
  }, []);

  const removeFeeBand = useCallback((id: string) => {
    setState((s) => ({
      ...s,
      filters: { ...s.filters, feeBands: s.filters.feeBands.filter((b) => b.id !== id) },
    }));
  }, []);

  const api = useMemo(
    () => ({ state, upsertStream, upsertCourse, upsertCollege, upsertCity, setFilters, upsertFeeBand, removeFeeBand }),
    [state, upsertStream, upsertCourse, upsertCollege, upsertCity, setFilters, upsertFeeBand, removeFeeBand],
  );

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}

export function useCatalog(): CatalogApi {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useCatalog must be used inside <CatalogProvider>");
  return ctx;
}
