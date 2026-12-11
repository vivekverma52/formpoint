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
  seedContent,
  type CollegeRankRow,
  type ContentCategory,
  type ContentCoupon,
  type ContentDeadline,
  type ContentExam,
  type ContentNews,
  type ContentScholarship,
  type ContentState,
  type FeaturedConfig,
  type HomeCms,
  type LeadItem,
  type LeadSettings,
  type PredictorConfig,
  type ToolCardItem,
} from "./dummy-content";

function replaceById<T extends { id: string }>(list: T[], row: T): T[] {
  const i = list.findIndex((x) => x.id === row.id);
  if (i < 0) return [...list, row];
  const next = list.slice();
  next[i] = row;
  return next;
}

interface ContentApi {
  state: ContentState;
  setHome: (home: HomeCms) => void;
  setFeatured: (featured: FeaturedConfig) => void;
  upsertTool: (tool: Omit<ToolCardItem, "id"> & { id?: string }) => void;
  upsertNews: (row: Omit<ContentNews, "id"> & { id?: string }) => void;
  upsertExam: (row: Omit<ContentExam, "id"> & { id?: string }) => void;
  upsertDeadline: (row: Omit<ContentDeadline, "id"> & { id?: string }) => void;
  upsertScholarship: (row: Omit<ContentScholarship, "id"> & { id?: string }) => void;
  upsertCoupon: (row: Omit<ContentCoupon, "id"> & { id?: string }) => void;
  upsertCategory: (row: Omit<ContentCategory, "id"> & { id?: string }) => void;
  upsertRank: (row: Omit<CollegeRankRow, "id"> & { id?: string }) => void;
  setPredictor: (predictor: PredictorConfig) => void;
  upsertLead: (row: Omit<LeadItem, "id"> & { id?: string }) => void;
  setLeadSettings: (settings: LeadSettings) => void;
}

const Ctx = createContext<ContentApi | null>(null);

export function ContentProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<ContentState>(() => seedContent());

  const setHome = useCallback((home: HomeCms) => setState((s) => ({ ...s, home })), []);
  const setFeatured = useCallback((featured: FeaturedConfig) => setState((s) => ({ ...s, featured })), []);
  const setPredictor = useCallback((predictor: PredictorConfig) => setState((s) => ({ ...s, predictor })), []);
  const setLeadSettings = useCallback((leadSettings: LeadSettings) => setState((s) => ({ ...s, leadSettings })), []);

  const upsertTool = useCallback((row: Omit<ToolCardItem, "id"> & { id?: string }) => {
    const full: ToolCardItem = { ...row, id: row.id ?? newId("tool") };
    setState((s) => ({
      ...s,
      featured: {
        ...s.featured,
        tools: replaceById(s.featured.tools, full).sort((a, b) => a.sortOrder - b.sortOrder),
      },
    }));
  }, []);

  const upsertNews = useCallback((row: Omit<ContentNews, "id"> & { id?: string }) => {
    const full: ContentNews = { ...row, id: row.id ?? newId("news") };
    setState((s) => ({ ...s, news: replaceById(s.news, full) }));
  }, []);

  const upsertExam = useCallback((row: Omit<ContentExam, "id"> & { id?: string }) => {
    const full: ContentExam = { ...row, id: row.id ?? newId("exam") };
    setState((s) => ({ ...s, exams: replaceById(s.exams, full) }));
  }, []);

  const upsertDeadline = useCallback((row: Omit<ContentDeadline, "id"> & { id?: string }) => {
    const full: ContentDeadline = { ...row, id: row.id ?? newId("dl") };
    setState((s) => ({ ...s, deadlines: replaceById(s.deadlines, full) }));
  }, []);

  const upsertScholarship = useCallback((row: Omit<ContentScholarship, "id"> & { id?: string }) => {
    const full: ContentScholarship = { ...row, id: row.id ?? newId("sch") };
    setState((s) => ({ ...s, scholarships: replaceById(s.scholarships, full) }));
  }, []);

  const upsertCoupon = useCallback((row: Omit<ContentCoupon, "id"> & { id?: string }) => {
    const full: ContentCoupon = { ...row, id: row.id ?? newId("cpn") };
    setState((s) => ({ ...s, coupons: replaceById(s.coupons, full) }));
  }, []);

  const upsertCategory = useCallback((row: Omit<ContentCategory, "id"> & { id?: string }) => {
    const full: ContentCategory = { ...row, id: row.id ?? newId("cat") };
    setState((s) => ({ ...s, categories: replaceById(s.categories, full) }));
  }, []);

  const upsertRank = useCallback((row: Omit<CollegeRankRow, "id"> & { id?: string }) => {
    const full: CollegeRankRow = { ...row, id: row.id ?? newId("rank") };
    setState((s) => ({ ...s, ranks: replaceById(s.ranks, full) }));
  }, []);

  const upsertLead = useCallback((row: Omit<LeadItem, "id"> & { id?: string }) => {
    const full: LeadItem = { ...row, id: row.id ?? newId("lead") };
    setState((s) => ({ ...s, leads: replaceById(s.leads, full) }));
  }, []);

  const api = useMemo(
    () => ({
      state, setHome, setFeatured, upsertTool, upsertNews, upsertExam, upsertDeadline,
      upsertScholarship, upsertCoupon, upsertCategory, upsertRank, setPredictor, upsertLead, setLeadSettings,
    }),
    [state, setHome, setFeatured, upsertTool, upsertNews, upsertExam, upsertDeadline, upsertScholarship, upsertCoupon, upsertCategory, upsertRank, setPredictor, upsertLead, setLeadSettings],
  );

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}

export function useContent(): ContentApi {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useContent must be used inside <ContentProvider>");
  return ctx;
}
