"use server";
/**
 * Whole-list replace actions for the Phase 4 CMS's small ordered lists (home sections, featured tools, the
 * three homepage teaser-card types, and a category's items). These don't fit ops/actions.ts's OPS table —
 * the body is an array assembled from indexed form fields, not a flat object — but keep the same plain-HTML-
 * form, no-client-JS shape as the rest of this console: a page renders current rows plus a few blank spares
 * in one form, this parses whichever rows actually have data, and PUTs the resulting array.
 */
import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { ApiError, backendFetch } from "@/lib/backend/services";
import { getAccessToken } from "@/lib/backend/session";

function parseRows(fd: FormData, prefix: string, fields: string[], maxRows: number): Record<string, string>[] {
  const rows: Record<string, string>[] = [];
  for (let i = 0; i < maxRows; i++) {
    const row: Record<string, string> = {};
    let hasAny = false;
    for (const field of fields) {
      const v = String(fd.get(`${prefix}[${i}].${field}`) ?? "").trim();
      row[field] = v;
      if (v) hasAny = true;
    }
    if (hasAny) rows.push(row);
  }
  return rows;
}

async function putList(back: string, path: string, body: unknown): Promise<void> {
  const go = (k: "done" | "error", msg: string) => redirect(`${back}?${k}=${encodeURIComponent(msg)}`);
  const token = await getAccessToken({ refresh: true });
  if (!token) redirect(`/login?next=${encodeURIComponent(back)}`);
  try {
    await backendFetch<unknown>("autofill", path, { method: "PUT", body, token });
  } catch (e) {
    return go("error", e instanceof ApiError ? (e.status === 403 ? "You don't have permission to do that." : e.message) : "The service couldn't be reached.");
  }
  revalidatePath(back);
  revalidateTag("content:home");
  revalidateTag("content:news");
  revalidateTag("content:categories");
  revalidateTag("content:predictor");
  return go("done", "Saved.");
}

const back = (fd: FormData) => {
  const raw = String(fd.get("back") ?? "/owner-dashboard/ops/content");
  return raw.startsWith("/owner-dashboard") ? (raw.split("?")[0] ?? "/owner-dashboard/ops/content") : "/owner-dashboard/ops/content";
};

export async function replaceHomeSectionsAction(fd: FormData): Promise<void> {
  const rows = parseRows(fd, "section", ["key", "title", "visible", "sortOrder"], 20).map((r) => ({
    key: r.key, title: r.title || r.key, visible: r.visible === "on", sortOrder: Number(r.sortOrder) || 0,
  }));
  return putList(back(fd), "/admin/content/home/sections", rows);
}

export async function replaceFeaturedToolsAction(fd: FormData): Promise<void> {
  const rows = parseRows(fd, "tool", ["title", "description", "href", "icon", "tone", "sortOrder", "active"], 20)
    .filter((r) => r.title && r.href)
    .map((r) => ({ title: r.title, description: r.description || null, href: r.href, icon: r.icon || null, tone: r.tone || null, sortOrder: Number(r.sortOrder) || 0, active: r.active === "on" }));
  return putList(back(fd), "/admin/content/featured/tools", rows);
}

export async function replaceExamTeasersAction(fd: FormData): Promise<void> {
  const rows = parseRows(fd, "exam", ["key", "fullName", "conductedBy", "examDate", "unit", "acceptedBy", "sortOrder", "active"], 20)
    .filter((r) => r.key && r.fullName)
    .map((r) => ({ key: r.key, fullName: r.fullName, conductedBy: r.conductedBy || null, examDate: r.examDate || null, unit: r.unit || null, acceptedBy: r.acceptedBy || null, sortOrder: Number(r.sortOrder) || 0, active: r.active === "on" }));
  return putList(back(fd), "/admin/content/exam-teasers", rows);
}

export async function replaceDeadlinesAction(fd: FormData): Promise<void> {
  const rows = parseRows(fd, "deadline", ["title", "byText", "deadlineDate", "exam", "sortOrder", "active"], 20)
    .filter((r) => r.title)
    .map((r) => ({ title: r.title, byText: r.byText || null, deadlineDate: r.deadlineDate || null, exam: r.exam || null, sortOrder: Number(r.sortOrder) || 0, active: r.active === "on" }));
  return putList(back(fd), "/admin/content/deadlines", rows);
}

export async function replaceScholarshipTeasersAction(fd: FormData): Promise<void> {
  const rows = parseRows(fd, "scholarship", ["name", "byText", "amount", "per", "eligibility", "sortOrder", "active"], 20)
    .filter((r) => r.name)
    .map((r) => ({ name: r.name, byText: r.byText || null, amount: r.amount || null, per: r.per || null, eligibility: r.eligibility || null, sortOrder: Number(r.sortOrder) || 0, active: r.active === "on" }));
  return putList(back(fd), "/admin/content/scholarship-teasers", rows);
}

export async function replaceCategoryRelaxAction(fd: FormData): Promise<void> {
  const rows = parseRows(fd, "relax", ["category", "rankMult", "relax", "sortOrder"], 20)
    .filter((r) => r.category)
    .map((r) => ({ category: r.category, rankMult: Number(r.rankMult) || 0, relax: Number(r.relax) || 0, sortOrder: Number(r.sortOrder) || 0 }));
  return putList(back(fd), "/admin/content/predictor/category-relax", rows);
}

export async function replaceJeeCurveAction(fd: FormData): Promise<void> {
  const rows = parseRows(fd, "point", ["marks", "percentile", "sortOrder"], 30)
    .filter((r) => r.marks && r.percentile)
    .map((r) => ({ marks: Number(r.marks) || 0, percentile: Number(r.percentile) || 0, sortOrder: Number(r.sortOrder) || 0 }));
  return putList(back(fd), "/admin/content/predictor/jee-curve", rows);
}

export async function replaceCouponCardsAction(fd: FormData): Promise<void> {
  const toArray = (v: string) => (v ? v.split(",").map((x) => x.trim()).filter(Boolean) : []);
  const rows = parseRows(fd, "coupon", ["slug", "shortLabel", "name", "city", "logoPath", "courses", "couponCourses", "sortOrder", "active"], 20)
    .filter((r) => r.slug && r.name)
    .map((r) => ({
      slug: r.slug, shortLabel: r.shortLabel || null, name: r.name, city: r.city || null, logoPath: r.logoPath || null,
      courses: toArray(r.courses ?? ""), couponCourses: toArray(r.couponCourses ?? ""), sortOrder: Number(r.sortOrder) || 0, active: r.active === "on",
    }));
  return putList(back(fd), "/admin/content/coupons", rows);
}

export async function replaceCategoryItemsAction(fd: FormData): Promise<void> {
  const categoryId = String(fd.get("categoryId") ?? "").trim();
  const rows = parseRows(fd, "item", ["listKey", "label", "note", "href", "sortOrder"], 30)
    .filter((r) => r.listKey && r.label)
    .map((r) => ({ listKey: r.listKey, label: r.label, note: r.note || null, href: r.href || null, sortOrder: Number(r.sortOrder) || 0 }));
  return putList(back(fd), `/admin/content/categories/${encodeURIComponent(categoryId)}/items`, rows);
}
