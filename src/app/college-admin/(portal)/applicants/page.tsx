import { Users } from "lucide-react";
import Link from "next/link";
import { SectionCard } from "@/components/app-shell/SectionCard";
import { collegeAdminGet, collegeAdminSession, qs } from "@/lib/college-admin";
import { cn } from "@/lib/utils";
import { DataTable, LoadError, Pager } from "../../ui";

export const metadata = { title: "Applicants" };

type SP = { searchParams: Promise<Record<string, string | string[] | undefined>> };
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() || "";
const PAGE = 50;
/** Application statuses, in the order an application moves through them (same set as /college/dashboard). */
const STATUSES = ["DRAFT", "SUBMITTED", "FEE_PAID", "UNDER_REVIEW", "OFFERED", "SEAT_CONFIRMED", "ENROLLED", "REJECTED", "WITHDRAWN", "REFUNDED"];
const pretty = (v: string) => v.charAt(0) + v.slice(1).toLowerCase().replace(/_/g, " ");

/** GET /colleges/{id}/applicants?status=&limit=&offset= — payment-service, not autofill (the id-in-path confuses the generic prefix table, so this is always called with the explicit "payment" service). */
export default async function ApplicantsPage({ searchParams }: SP) {
  const sp = await searchParams;
  const { token, institutionId } = await collegeAdminSession();
  const id = institutionId as string;
  const status = one(sp.status).toUpperCase();
  const page = Math.max(1, Number(one(sp.page)) || 1);

  const res = await collegeAdminGet<Record<string, unknown>[]>(
    "payment", `/colleges/${id}/applicants${qs({ status, limit: PAGE + 1, offset: (page - 1) * PAGE })}`, token,
  );
  const rows = res.ok ? res.data : [];
  const hasNext = rows.length > PAGE;
  const href = (p: number) => `/college-admin/applicants${qs({ status, page: p > 1 ? p : undefined })}`;
  const chips = [{ value: "", label: "All" }, ...STATUSES.map((v) => ({ value: v, label: pretty(v) })),
    // A status from an old link that isn't in our list still shows as selected.
    ...(status && !STATUSES.includes(status) ? [{ value: status, label: pretty(status) }] : [])];

  return (
    <>
      <h1 className="sr-only">Applicants</h1>

      <nav aria-label="Filter by status" className="no-scrollbar -mx-4 mb-5 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        <ul className="m-0 flex w-max list-none gap-1.5 p-0 sm:w-auto sm:flex-wrap">
          {chips.map((c) => {
            const on = c.value === status;
            return (
              <li key={c.value || "all"}>
                <Link href={`/college-admin/applicants${qs({ status: c.value })}`} aria-current={on ? "page" : undefined}
                  className={cn("inline-flex rounded-full border px-3.5 py-1.5 text-[13px] font-semibold whitespace-nowrap transition-colors",
                    on ? "border-foreground bg-foreground text-background" : "border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground")}>
                  {c.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <SectionCard icon={<Users />} tone="green" title={status ? `${pretty(status)} applicants` : "All applicants"}
        description={res.ok ? `Students who've registered or applied through your page · page ${page}` : undefined}>
        {!res.ok ? <LoadError message={res.message} /> : (
          <div className="grid gap-4">
            <DataTable rows={rows.slice(0, PAGE)} empty={status ? `No applicants with the status “${pretty(status)}”.` : "No applicants yet. They'll appear here once students apply through your page."} />
            <Pager page={page} hasNext={hasNext} href={href} />
          </div>
        )}
      </SectionCard>
    </>
  );
}
