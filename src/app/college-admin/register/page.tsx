import { Building2, CheckCircle2, Clock3, Globe, MapPin, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import "@/styles/app.css";
import { Suspense } from "react";
import { SubmitButton } from "@/components/console/SubmitButton";
import { SuccessToast } from "@/components/console/SuccessToast";
import { Alert } from "@/components/shadcn/alert";
import { Card, CardContent } from "@/components/shadcn/card";
import { FieldGroup, Input, Select } from "@/components/shadcn/field";
import { FadeIn } from "@/components/shadcn/motion";
import { backendFetch } from "@/lib/backend/services";
import { getAccessToken } from "@/lib/backend/session";
import { registerCollegeAction } from "../actions";

export const metadata = { title: "Register a college" };
export const dynamic = "force-dynamic";

interface RefOption { id: string; name: string }

async function submit(fd: FormData) {
  "use server";
  const res = await registerCollegeAction(fd);
  redirect(`/college-admin/register?${res.ok ? "done" : "error"}=${encodeURIComponent(res.message)}`);
}

type SP = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const NEXT = [
  { icon: Clock3, text: "FormPoint's ops team reviews your details." },
  { icon: ShieldCheck, text: "Once approved, your account gets the college portal." },
  { icon: CheckCircle2, text: "Add courses, fees, photos, offers and coupons, and see your applicants." },
];

/** POST /colleges/register — any signed-in account (not institution-scoped yet, see layout.tsx's own doc comment on why this page sits outside the (portal) route group). */
export default async function RegisterCollegePage({ searchParams }: SP) {
  const sp = await searchParams;
  const token = await getAccessToken({ refresh: true });
  if (!token) redirect("/login?next=/college-admin/register");
  const states = await backendFetch<RefOption[]>("autofill", "/ref/states", { token }).catch(() => [] as RefOption[]);
  const done = typeof sp.done === "string" ? sp.done : null;
  const error = typeof sp.error === "string" ? sp.error : null;
  const choose = { value: "", label: "Choose…", disabled: true };

  return (
    <div data-console-shell className="min-h-dvh bg-background">
      <header className="border-b border-border bg-card/70 backdrop-blur">
        <div className="mx-auto flex max-w-[1080px] items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5 text-foreground" aria-label="FormPoint home">
            <svg viewBox="0 0 32 32" width="24" height="24" aria-hidden className="fill-current">
              <path fillRule="evenodd" d="M6.5 3H17a8.5 8.5 0 0 1 0 17h-6v7a2 2 0 0 1-2 2H6.5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm4.5 6v5.5h5.5a2.75 2.75 0 0 0 0-5.5Z" />
              <rect x="9" y="9.75" width="7" height="4" rx="2" className="fill-primary" />
              <circle cx="24.5" cy="26" r="3.5" className="fill-primary" />
            </svg>
            <span className="text-lg leading-none font-semibold tracking-[-0.02em]">FormPoint<i className="ml-px inline-block size-[0.2em] rounded-full bg-primary" aria-hidden /></span>
          </Link>
          <Link href="/profile" className="text-sm font-medium text-muted-foreground hover:text-foreground">My profile</Link>
        </div>
      </header>

      <div className="mx-auto grid max-w-[1080px] items-start gap-8 px-4 pt-8 pb-20 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)] lg:pt-14">
        <FadeIn className="lg:sticky lg:top-10">
          <p className="m-0 mb-3 text-xs font-semibold tracking-[0.14em] text-primary uppercase">For colleges</p>
          <h1 className="m-0 text-[clamp(28px,4vw,40px)] leading-[1.08] font-bold tracking-[-0.03em] text-foreground">
            Bring your college to <span className="text-brand">FormPoint</span>
          </h1>
          <p className="mt-3 mb-0 max-w-[46ch] text-[15px] text-muted-foreground">Students find colleges, compare them and apply here. Register yours to manage how it appears and who applies.</p>
          <ol className="m-0 mt-7 grid list-none gap-3 p-0">
            {NEXT.map((n, i) => (
              <li key={n.text} className="flex items-start gap-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary"><n.icon className="size-[17px]" aria-hidden /></span>
                <p className="m-0 pt-1.5 text-sm text-soft"><span className="text-faint tabular-nums">{i + 1}.</span> {n.text}</p>
              </li>
            ))}
          </ol>
        </FadeIn>

        <FadeIn delay={0.08}>
          <Card>
            <CardContent>
              {error && <Alert tone="error" className="mb-6">{error}</Alert>}
              {done && <Suspense fallback={null}><SuccessToast message={done} /></Suspense>}
              <form action={submit} className="grid gap-8">
                <FieldGroup title="Institution" icon={<Building2 />}>
                  <Input label="College or institution name" name="name" required maxLength={200} placeholder="As it appears on official documents" />
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Select label="Institution type" name="institutionType" required defaultValue="" options={[choose,
                      { value: "UNIVERSITY", label: "University" }, { value: "DEEMED_UNIVERSITY", label: "Deemed university" },
                      { value: "COLLEGE", label: "College" }, { value: "STANDALONE", label: "Standalone institute" }]} />
                    <Select label="Ownership" name="ownership" required defaultValue="" options={[choose,
                      { value: "PRIVATE", label: "Private" }, { value: "PRIVATE_AIDED", label: "Private (aided)" },
                      { value: "STATE_GOVT", label: "State government" }, { value: "CENTRAL_GOVT", label: "Central government" },
                      { value: "PPP", label: "Public–private partnership" }]} />
                  </div>
                  <Input label="Established year" name="establishedYear" type="number" min={1800} max={2027} className="sm:max-w-[200px]" />
                </FieldGroup>

                <FieldGroup title="Location" icon={<MapPin />}>
                  <Select label="State" name="stateCode" required defaultValue="" options={[choose, ...states.map((st) => ({ value: st.id, label: st.name }))]} />
                  <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_160px]">
                    <Input label="Address line" name="addressLine" maxLength={300} />
                    <Input label="PIN code" name="pincode" maxLength={10} inputMode="numeric" />
                  </div>
                </FieldGroup>

                <FieldGroup title="Contact" icon={<Globe />}>
                  <Input label="Website" name="websiteUrl" type="url" placeholder="https://" />
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Input label="Contact email" name="email" type="email" />
                    <Input label="Contact phone" name="phone" type="tel" placeholder="+91" />
                  </div>
                </FieldGroup>

                <div className="flex flex-wrap items-center justify-end gap-3 border-t border-border pt-5">
                  <SubmitButton variant="brand" size="lg" pendingText="Submitting…">Submit for review</SubmitButton>
                </div>
              </form>
            </CardContent>
          </Card>
        </FadeIn>
      </div>
    </div>
  );
}
